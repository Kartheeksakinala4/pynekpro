/**
 * PYNEK Pro — PhotoSafe
 * ---------------------------------------------------------------------------
 * Removes hidden metadata from photos by re-drawing the visible pixels onto a
 * canvas and re-encoding them. Everything happens in the browser: the photo is
 * never uploaded anywhere.
 *
 * Metadata inspection reads the file's structure directly (JPEG segments,
 * PNG chunks, WebP RIFF chunks) and extracts common EXIF fields, including
 * GPS location. After processing, the SAME inspector runs on the output file
 * so the "removed" message reflects what was actually verified.
 *
 * Exposes window.PhotoSafe.inspect(arrayBuffer) for reuse and testing.
 */
(function () {
  "use strict";

  var SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  var MAX_FILE_BYTES = 30 * 1024 * 1024;
  var MAX_PIXELS = 40 * 1000 * 1000; // stays within mobile browser canvas limits

  /* =======================================================================
     Metadata inspector
     ======================================================================= */

  var EXIF_TAGS = {
    0x010f: "Make", 0x0110: "Model", 0x0131: "Software", 0x0132: "DateTime", 0x013b: "Artist",
    0x8298: "Copyright", 0x0112: "Orientation", 0x010e: "ImageDescription", 0xa430: "CameraOwnerName",
    0x9003: "DateTimeOriginal", 0x9004: "DateTimeDigitized", 0xa434: "LensModel", 0xa433: "LensMake",
    0xa431: "BodySerialNumber", 0xa435: "LensSerialNumber", 0x9010: "OffsetTime", 0xa420: "ImageUniqueID",
    0x829a: "ExposureTime", 0x829d: "FNumber", 0x8827: "ISO", 0x920a: "FocalLength", 0x9286: "UserComment"
  };

  var FRIENDLY = {
    Make: "Camera / phone maker", Model: "Camera / phone model", Software: "Software used",
    DateTime: "Date modified", DateTimeOriginal: "Date taken", DateTimeDigitized: "Date digitised",
    Artist: "Author name", Copyright: "Copyright notice", CameraOwnerName: "Camera owner name",
    BodySerialNumber: "Camera serial number", LensSerialNumber: "Lens serial number", LensModel: "Lens model",
    LensMake: "Lens maker", ImageDescription: "Description", ImageUniqueID: "Unique image ID",
    OffsetTime: "Time zone offset", ExposureTime: "Exposure time", FNumber: "Aperture",
    ISO: "ISO", FocalLength: "Focal length", Orientation: "Orientation", UserComment: "User comment"
  };

  var SENSITIVE = ["GPS", "Make", "Model", "DateTimeOriginal", "DateTime", "Artist", "CameraOwnerName", "BodySerialNumber", "LensSerialNumber", "ImageUniqueID", "Software"];

  function ascii(view, offset, length) {
    var s = "";
    for (var i = 0; i < length && offset + i < view.byteLength; i++) {
      var c = view.getUint8(offset + i);
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s;
  }

  function cleanText(s) {
    return String(s).replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  }

  /** Parse a TIFF/EXIF block. Returns { fields: {}, gps: {lat, lon, alt} | null } */
  function parseTiff(view, start, length) {
    var out = { fields: {}, gps: null, hasGpsBlock: false };
    if (length < 8) return out;
    var order = view.getUint16(start);
    var little = order === 0x4949;
    if (!little && order !== 0x4d4d) return out;
    var end = start + length;

    function u16(o) { return view.getUint16(o, little); }
    function u32(o) { return view.getUint32(o, little); }
    function safe(o, n) { return o >= start && o + n <= end; }

    var TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

    function readValue(entry) {
      var type = u16(entry + 2);
      var count = u32(entry + 4);
      var size = (TYPE_SIZE[type] || 1) * count;
      var valueOffset = size > 4 ? start + u32(entry + 8) : entry + 8;
      if (!safe(valueOffset, Math.min(size, 4096))) return null;
      if (type === 2) return ascii(view, valueOffset, Math.min(count, 512));
      if (type === 3) return count === 1 ? u16(valueOffset) : readArray(valueOffset, count, 2, function (o) { return u16(o); });
      if (type === 4) return count === 1 ? u32(valueOffset) : readArray(valueOffset, count, 4, function (o) { return u32(o); });
      if (type === 5 || type === 10) {
        var arr = readArray(valueOffset, count, 8, function (o) {
          var num = type === 10 ? view.getInt32(o, little) : u32(o);
          var den = type === 10 ? view.getInt32(o + 4, little) : u32(o + 4);
          return den ? num / den : 0;
        });
        return count === 1 ? arr[0] : arr;
      }
      if (type === 7) return "(binary data)";
      return null;
    }

    function readArray(offset, count, stride, fn) {
      var arr = [];
      for (var i = 0; i < Math.min(count, 64); i++) {
        if (!safe(offset + i * stride, stride)) break;
        arr.push(fn(offset + i * stride));
      }
      return arr;
    }

    function readIfd(offset, handler, depth) {
      if (depth > 4 || !safe(offset, 2)) return;
      var entries = u16(offset);
      if (entries > 512) return;
      for (var i = 0; i < entries; i++) {
        var entry = offset + 2 + i * 12;
        if (!safe(entry, 12)) return;
        handler(u16(entry), entry, depth);
      }
    }

    var ifd0 = start + u32(start + 4);
    var gpsRaw = {};

    function mainHandler(tag, entry, depth) {
      if (tag === 0x8769) { // Exif sub-IFD
        readIfd(start + u32(entry + 8), mainHandler, depth + 1);
        return;
      }
      if (tag === 0x8825) { // GPS IFD
        out.hasGpsBlock = true;
        readIfd(start + u32(entry + 8), function (gtag, gentry) {
          gpsRaw[gtag] = readValue(gentry);
        }, depth + 1);
        return;
      }
      var name = EXIF_TAGS[tag];
      if (!name) return;
      var value = readValue(entry);
      if (value === null || value === "" || value === undefined) return;
      if (typeof value === "number" && name === "ExposureTime") value = value < 1 ? "1/" + Math.round(1 / value) + " s" : value + " s";
      else if (typeof value === "number" && name === "FNumber") value = "f/" + value.toFixed(1);
      else if (typeof value === "number" && name === "FocalLength") value = value.toFixed(1) + " mm";
      if (Array.isArray(value)) value = value.join(", ");
      out.fields[name] = cleanText(value);
    }

    readIfd(ifd0, mainHandler, 0);

    function toDecimal(dms, ref) {
      if (!Array.isArray(dms) || dms.length < 3) return null;
      var dec = dms[0] + dms[1] / 60 + dms[2] / 3600;
      if (ref === "S" || ref === "W") dec = -dec;
      return isFinite(dec) ? dec : null;
    }
    var lat = toDecimal(gpsRaw[2], gpsRaw[1]);
    var lon = toDecimal(gpsRaw[4], gpsRaw[3]);
    if (lat !== null && lon !== null && !(lat === 0 && lon === 0)) {
      out.gps = { lat: lat, lon: lon, alt: typeof gpsRaw[6] === "number" ? gpsRaw[6] : null };
    }
    return out;
  }

  /**
   * Inspect an image file's bytes.
   * @returns {{format:string, blocks:string[], fields:Object, gps:Object|null, unknownFormat:boolean}}
   */
  function inspect(buffer) {
    var view = new DataView(buffer);
    var report = { format: "unknown", blocks: [], fields: {}, gps: null, hasGpsBlock: false, unknownFormat: false };
    function addBlock(name) { if (report.blocks.indexOf(name) === -1) report.blocks.push(name); }
    function mergeExif(parsed) {
      Object.keys(parsed.fields).forEach(function (k) { report.fields[k] = parsed.fields[k]; });
      if (parsed.gps) report.gps = parsed.gps;
      if (parsed.hasGpsBlock) report.hasGpsBlock = true;
    }

    if (view.byteLength < 12) { report.unknownFormat = true; return report; }

    // JPEG
    if (view.getUint16(0) === 0xffd8) {
      report.format = "JPEG";
      var offset = 2;
      while (offset + 4 <= view.byteLength) {
        if (view.getUint8(offset) !== 0xff) break;
        var marker = view.getUint8(offset + 1);
        if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { offset += 2; continue; }
        if (marker === 0xda || marker === 0xd9) break; // start of scan / end
        var len = view.getUint16(offset + 2);
        if (len < 2) break;
        var segStart = offset + 4;
        var segLen = len - 2;
        if (marker === 0xe1) {
          var header = ascii(view, segStart, 6);
          if (header === "Exif") {
            addBlock("EXIF");
            mergeExif(parseTiff(view, segStart + 6, Math.min(segLen - 6, view.byteLength - segStart - 6)));
          } else if (ascii(view, segStart, 28).indexOf("http://ns.adobe.com/xap") === 0) {
            addBlock("XMP");
          } else {
            addBlock("APP1 data");
          }
        } else if (marker === 0xed) {
          addBlock("IPTC / Photoshop");
        } else if (marker === 0xe2) {
          var e2 = ascii(view, segStart, 11);
          if (e2 === "ICC_PROFILE") addBlock("ICC colour profile");
          else if (e2.indexOf("MPF") === 0) addBlock("Multi-picture data");
          else addBlock("APP2 data");
        } else if (marker === 0xfe) {
          addBlock("Comment");
          var comment = cleanText(ascii(view, segStart, Math.min(segLen, 200)));
          if (comment) report.fields.Comment = comment;
        } else if (marker >= 0xe3 && marker <= 0xef) {
          addBlock("Maker / app data (APP" + (marker - 0xe0) + ")");
        }
        offset += 2 + len;
      }
      return report;
    }

    // PNG
    if (view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
      report.format = "PNG";
      var p = 8;
      while (p + 12 <= view.byteLength) {
        var clen = view.getUint32(p);
        var type = ascii(view, p + 4, 4);
        var dataStart = p + 8;
        if (type === "eXIf") {
          addBlock("EXIF");
          mergeExif(parseTiff(view, dataStart, Math.min(clen, view.byteLength - dataStart)));
        } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
          var keyword = cleanText(ascii(view, dataStart, Math.min(clen, 79)));
          if (/XML:com\.adobe\.xmp/i.test(keyword)) addBlock("XMP");
          else {
            addBlock("Text notes");
            if (keyword && type === "tEXt") {
              var val = cleanText(ascii(view, dataStart + keyword.length + 1, Math.min(clen - keyword.length - 1, 200)));
              report.fields["Text: " + keyword] = val || "(present)";
            } else if (keyword) {
              report.fields["Text: " + keyword] = "(present)";
            }
          }
        } else if (type === "tIME") {
          addBlock("Modification time");
        } else if (type === "iCCP") {
          addBlock("ICC colour profile");
        } else if (type === "IEND") {
          break;
        }
        p += 12 + clen;
      }
      return report;
    }

    // WebP (RIFF....WEBP)
    if (ascii(view, 0, 4) === "RIFF" && ascii(view, 8, 4) === "WEBP") {
      report.format = "WebP";
      var w = 12;
      while (w + 8 <= view.byteLength) {
        var fourcc = ascii(view, w, 4);
        var size = view.getUint32(w + 4, true);
        var ds = w + 8;
        if (fourcc === "EXIF") {
          addBlock("EXIF");
          var exifStart = ascii(view, ds, 4) === "Exif" ? ds + 6 : ds;
          mergeExif(parseTiff(view, exifStart, Math.min(size, view.byteLength - exifStart)));
        } else if (fourcc === "XMP ") {
          addBlock("XMP");
        } else if (fourcc === "ICCP") {
          addBlock("ICC colour profile");
        }
        w += 8 + size + (size % 2);
      }
      return report;
    }

    report.unknownFormat = true;
    return report;
  }

  window.PhotoSafe = { inspect: inspect };

  /* =======================================================================
     User interface
     ======================================================================= */

  var root = document.querySelector("[data-photosafe]");
  if (!root || !window.PYNEK) return;

  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;

  var fileInput = document.getElementById("ps-file");
  var dropzone = document.getElementById("ps-dropzone");
  var workspace = document.getElementById("ps-workspace");
  var status = document.getElementById("ps-status");
  var live = document.getElementById("ps-live");
  var originalImg = document.getElementById("ps-original");
  var originalPh = document.getElementById("ps-original-placeholder");
  var originalMeta = document.getElementById("ps-original-meta");
  var processedImg = document.getElementById("ps-processed");
  var processedPh = document.getElementById("ps-processed-placeholder");
  var processedMeta = document.getElementById("ps-processed-meta");
  var report = document.getElementById("ps-report");
  var verify = document.getElementById("ps-verify");
  var processBtn = document.getElementById("ps-process");
  var downloadBtn = document.getElementById("ps-download");
  var resetBtn = document.getElementById("ps-reset");
  var formatSelect = document.getElementById("ps-format");
  var qualityRange = document.getElementById("ps-quality");
  var qualityOut = document.getElementById("ps-quality-out");
  var qualityField = document.getElementById("ps-quality-field");

  var state = { file: null, originalUrl: null, processedUrl: null, processedBlob: null, width: 0, height: 0 };

  function announce(text) {
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = text; }, 50);
  }

  function setStatus(kind, text) {
    P.clear(status);
    if (!text) return;
    var map = { info: ["callout--neutral", "info"], ok: ["callout--ok", "check-circle"], warn: ["callout--warn", "alert-circle"], error: ["callout--risk", "alert-triangle"], busy: ["callout--neutral", null] };
    var m = map[kind] || map.info;
    var iconNode = m[1] ? icon(m[1]) : el("span", { className: "spinner", "aria-hidden": "true" });
    status.appendChild(el("div", { className: "callout " + m[0] }, [iconNode, el("p", { text: text })]));
    announce(text);
  }

  function revoke(key) {
    if (state[key]) { URL.revokeObjectURL(state[key]); state[key] = null; }
  }

  function resetProcessed() {
    revoke("processedUrl");
    state.processedBlob = null;
    processedImg.hidden = true;
    processedImg.removeAttribute("src");
    processedPh.hidden = false;
    processedMeta.textContent = "";
    downloadBtn.hidden = true;
    P.clear(verify);
  }

  function resetAll() {
    revoke("originalUrl");
    resetProcessed();
    state.file = null;
    originalImg.hidden = true;
    originalImg.removeAttribute("src");
    originalPh.hidden = false;
    originalMeta.textContent = "";
    P.clear(report);
    setStatus(null, "");
    workspace.hidden = true;
    dropzone.hidden = false;
    fileInput.value = "";
    var chooseBtn = document.getElementById("ps-choose");
    if (chooseBtn) chooseBtn.focus();
  }

  function extensionFor(type) {
    return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  }

  function baseName(name) {
    return (name || "photo").replace(/\.[^.]+$/, "").replace(/[^\w\-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "photo";
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("decode")); };
      img.src = url;
    });
  }

  function handleFile(file) {
    if (!file) return;
    resetProcessed();
    P.clear(report);

    var type = (file.type || "").toLowerCase();
    var name = file.name || "image";
    if (/\.(heic|heif)$/i.test(name) || type === "image/heic" || type === "image/heif") {
      setStatus("error", "HEIC/HEIF photos (common on iPhone) aren't supported by most browsers. On iPhone, choose \"Most Compatible\" in Settings › Camera › Formats, or share the photo as JPEG first.");
      return;
    }
    if (SUPPORTED_TYPES.indexOf(type) === -1) {
      setStatus("error", "This file type isn't supported. Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setStatus("error", "This photo is " + P.formatBytes(file.size) + ". PhotoSafe supports images up to " + P.formatBytes(MAX_FILE_BYTES) + ".");
      return;
    }

    state.file = file;
    dropzone.hidden = true;
    workspace.hidden = false;
    setStatus("busy", "Reading your photo on this device…");

    revoke("originalUrl");
    state.originalUrl = URL.createObjectURL(file);

    Promise.all([file.arrayBuffer(), loadImage(state.originalUrl)]).then(function (results) {
      var buffer = results[0];
      var img = results[1];
      state.width = img.naturalWidth;
      state.height = img.naturalHeight;

      originalImg.src = state.originalUrl;
      originalImg.alt = "Original photo preview: " + name;
      originalImg.hidden = false;
      originalPh.hidden = true;
      originalMeta.textContent = state.width + " × " + state.height + " px · " + P.formatBytes(file.size);

      // Default output format mirrors the input.
      formatSelect.value = type;
      syncQualityVisibility();

      var info = inspect(buffer);
      renderReport(info, name);

      if (state.width * state.height > MAX_PIXELS) {
        processBtn.disabled = true;
        setStatus("error", "This image is " + Math.round(state.width * state.height / 1e6) + " megapixels. To stay within browser limits, PhotoSafe supports up to " + MAX_PIXELS / 1e6 + " megapixels.");
        return;
      }
      processBtn.disabled = false;
      setStatus("info", "Photo loaded. Review what we found, then select \"Remove metadata\".");
    }).catch(function () {
      setStatus("error", "We couldn't open this image. It may be damaged or in a format your browser can't display.");
      processBtn.disabled = true;
    });
  }

  function renderReport(info, name) {
    P.clear(report);
    var hasFields = Object.keys(info.fields).length > 0;
    var hasBlocks = info.blocks.length > 0;

    var heading = el("h3", { className: "tool__title" }, [icon("search"), "What we found in this photo"]);
    report.appendChild(heading);

    if (info.unknownFormat) {
      report.appendChild(el("div", { className: "callout callout--warn mt-6" }, [icon("alert-circle"),
        el("p", { text: "We couldn't read this file's structure, so we can't list its metadata. Re-encoding will still produce a new image containing only the visible pixels." })]));
      return;
    }

    if (info.gps) {
      report.appendChild(el("div", { className: "callout callout--risk mt-6" }, [icon("map-pin"),
        el("div", null, [
          el("p", null, [el("strong", { text: "This photo contains location data. " }), "Anyone who receives the original file could see approximately where it was taken."]),
          el("p", { className: "hint", text: "Coordinates: " + info.gps.lat.toFixed(5) + ", " + info.gps.lon.toFixed(5) + (info.gps.alt !== null ? " · altitude " + Math.round(info.gps.alt) + " m" : "") })
        ])]));
    } else if (info.hasGpsBlock) {
      report.appendChild(el("div", { className: "callout callout--warn mt-6" }, [icon("map-pin"),
        el("p", { text: "This photo has a GPS section, but it doesn't contain readable coordinates." })]));
    }

    if (!hasFields && !hasBlocks) {
      report.appendChild(el("div", { className: "callout callout--ok mt-6" }, [icon("check-circle"),
        el("p", { text: "We didn't find any of the metadata types we check for (EXIF, GPS, XMP, IPTC, text notes or comments). You can still re-encode it for extra assurance." })]));
      return;
    }

    if (hasBlocks) {
      var chipRow = el("div", { className: "chip-group mt-6", "aria-label": "Metadata sections found" });
      info.blocks.forEach(function (b) { chipRow.appendChild(el("span", { className: "badge badge--navy", text: b })); });
      report.appendChild(el("p", { className: "hint mt-6", text: "Metadata sections in this " + info.format + " file:" }));
      report.appendChild(chipRow);
    }

    if (hasFields) {
      var table = el("table", { className: "meta-table mt-6" });
      table.appendChild(el("caption", { className: "visually-hidden", text: "Readable metadata fields" }));
      var tbody = el("tbody");
      Object.keys(info.fields).forEach(function (key) {
        var sensitive = SENSITIVE.indexOf(key) !== -1;
        tbody.appendChild(el("tr", { className: sensitive ? "is-sensitive" : null }, [
          el("th", { scope: "row", text: (FRIENDLY[key] || key) + (sensitive ? " (personal)" : "") }),
          el("td", { text: info.fields[key] })
        ]));
      });
      table.appendChild(tbody);
      report.appendChild(table);
    }

    report.appendChild(el("p", { className: "hint mt-6", text: "We show common fields only. Files can contain other metadata we can't read — re-encoding removes those too, as long as they're stored in the sections listed above." }));
  }

  function syncQualityVisibility() {
    var lossy = formatSelect.value !== "image/png";
    qualityField.hidden = !lossy;
  }

  function encode(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error("encode")); }, type, quality);
      } else {
        reject(new Error("encode"));
      }
    });
  }

  function process() {
    if (!state.file || !state.originalUrl) return;
    resetProcessed();
    processBtn.disabled = true;
    setStatus("busy", "Removing metadata — re-drawing your photo on this device…");

    var targetType = formatSelect.value;
    var quality = parseFloat(qualityRange.value);

    // Let the status paint before heavy work.
    setTimeout(function () {
      loadImage(state.originalUrl).then(function (img) {
        // The browser applies the EXIF orientation when decoding, so the
        // processed photo keeps the same visual rotation without the tag.
        var canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        var ctx = canvas.getContext("2d", { alpha: targetType !== "image/jpeg" });
        if (!ctx) throw new Error("canvas");
        if (targetType === "image/jpeg") {
          // JPEG has no transparency — use white instead of black behind transparent areas.
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0);
        return encode(canvas, targetType, quality).then(function (blob) {
          canvas.width = canvas.height = 0; // release memory promptly
          return blob;
        });
      }).then(function (blob) {
        var actualType = blob.type || targetType;
        state.processedBlob = blob;
        state.processedUrl = URL.createObjectURL(blob);
        processedImg.src = state.processedUrl;
        processedImg.alt = "Processed photo preview with metadata removed";
        processedImg.hidden = false;
        processedPh.hidden = true;
        processedMeta.textContent = state.width + " × " + state.height + " px · " + P.formatBytes(blob.size) + " · " + extensionFor(actualType).toUpperCase();

        downloadBtn.hidden = false;
        downloadBtn.setAttribute("download", baseName(state.file.name) + "-photosafe." + extensionFor(actualType));
        downloadBtn.href = state.processedUrl;

        if (actualType !== targetType) {
          setStatus("warn", "Your browser can't save " + extensionFor(targetType).toUpperCase() + " files, so the photo was saved as " + extensionFor(actualType).toUpperCase() + " instead.");
        }
        return blob.arrayBuffer().then(function (buf) { renderVerification(inspect(buf), actualType === targetType); });
      }).catch(function () {
        setStatus("error", "Something went wrong while processing this photo. Very large images can exceed your device's memory — try a smaller image or close other tabs.");
      }).finally(function () {
        processBtn.disabled = false;
      });
    }, 30);
  }

  function renderVerification(info, keepStatus) {
    P.clear(verify);
    var personal = Object.keys(info.fields).length > 0 || info.gps || info.hasGpsBlock;
    var remaining = info.blocks.filter(function (b) { return b !== "ICC colour profile"; });
    var box;
    if (info.unknownFormat) {
      box = el("div", { className: "callout callout--warn" }, [icon("alert-circle"),
        el("p", { text: "The photo was re-encoded, but we couldn't verify the new file's structure. Treat the result with caution." })]);
    } else if (!personal && remaining.length === 0) {
      box = el("div", { className: "callout callout--ok" }, [icon("shield-check"),
        el("div", null, [
          el("p", null, [el("strong", { text: "Verified: " }), "we re-checked the new file and found no EXIF, GPS, XMP, IPTC, text-note or comment sections."]),
          el("p", { className: "hint", text: "This verification covers the metadata types listed. It can't detect information that is visible in the picture itself, such as faces, street signs or screens." })
        ])]);
    } else {
      box = el("div", { className: "callout callout--warn" }, [icon("alert-circle"),
        el("p", { text: "The new file still contains: " + remaining.concat(personal ? ["personal fields"] : []).join(", ") + ". Please don't treat it as cleaned." })]);
    }
    verify.appendChild(box);
    if (keepStatus) setStatus("ok", "Done. Your cleaned photo is ready to download.");
    downloadBtn.focus();
  }

  /* ---------------- Events ---------------- */
  fileInput.addEventListener("change", function () {
    handleFile(fileInput.files && fileInput.files[0]);
  });

  var chooseBtn = document.getElementById("ps-choose");
  if (chooseBtn) chooseBtn.addEventListener("click", function () { fileInput.click(); });

  ["dragenter", "dragover"].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
    });
  });
  dropzone.addEventListener("drop", function (e) {
    var files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length) handleFile(files[0]);
  });
  // Prevent the browser from opening a photo dropped outside the zone.
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); });

  processBtn.addEventListener("click", process);
  resetBtn.addEventListener("click", resetAll);
  formatSelect.addEventListener("change", function () { syncQualityVisibility(); resetProcessed(); });
  qualityRange.addEventListener("input", function () {
    qualityOut.textContent = Math.round(parseFloat(qualityRange.value) * 100) + "%";
  });
  qualityRange.addEventListener("change", resetProcessed);

  // Feature detection
  var canvasOk = !!document.createElement("canvas").getContext;
  if (!canvasOk || !window.URL || !window.Blob || !Blob.prototype.arrayBuffer) {
    setStatus("error", "Your browser doesn't support the features PhotoSafe needs. Please update your browser or try a different one.");
    fileInput.disabled = true;
    if (chooseBtn) chooseBtn.disabled = true;
  }

  window.addEventListener("pagehide", function () { revoke("originalUrl"); revoke("processedUrl"); });
})();
