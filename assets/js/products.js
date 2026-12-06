/**
 * PYNEK Pro — Product catalogue configuration
 * ---------------------------------------------------------------------------
 * EDIT THIS FILE to change product status, pricing and purchasability.
 * Every page reads it at runtime (catalogue.js), so status badges, prices and
 * the catalogue update everywhere without touching HTML.
 *
 * status:      "available" | "early-access" | "coming-soon" | "in-development"
 * price:       { model: "free" | "one-time" | "subscription" | "tba", amount: number|null, currency: "INR", period: "month"|"year"|null }
 * purchasable: true only when a real commerce backend sells this product
 *              (also requires PYNEK_CONFIG.commerce.enabled = true)
 * sku / inventory: fill from your inventory system when products are stocked
 *
 * hardwareItems: individual hardware SKUs (empty until products are finalised).
 *   { id, line: "security-keys", name, manufacturer, model, specs: {…verified…}, price, status, sku, inventory, image }
 * bundles: kit definitions — keep status "concept" until every item is in stock.
 */
window.PYNEK_PRODUCTS = {
  "statuses": {
    "available": {
      "label": "Available"
    },
    "early-access": {
      "label": "Early Access"
    },
    "coming-soon": {
      "label": "Coming Soon"
    },
    "in-development": {
      "label": "In Development"
    }
  },
  "divisions": [
    {
      "id": "software",
      "label": "Cybersecurity Software"
    },
    {
      "id": "data-protection",
      "label": "Personal Data Protection"
    },
    {
      "id": "hardware",
      "label": "Security Hardware"
    }
  ],
  "categories": [
    {
      "id": "software-tools",
      "label": "Software Tools"
    },
    {
      "id": "data-protection",
      "label": "Data Protection"
    },
    {
      "id": "encryption",
      "label": "Encryption"
    },
    {
      "id": "personal-cloud",
      "label": "Personal Cloud"
    },
    {
      "id": "secure-wallet",
      "label": "Secure Wallet"
    },
    {
      "id": "security-hardware",
      "label": "Security Hardware"
    },
    {
      "id": "privacy-accessories",
      "label": "Privacy Accessories"
    }
  ],
  "products": [
    {
      "id": "linksafe",
      "name": "LinkSafe",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "available",
      "url": "products/linksafe.html",
      "image": "assets/images/products/linksafe.svg",
      "tagline": "Check suspicious links and QR codes before you open them.",
      "summary": "LinkSafe analyses the structure of web addresses and QR-linked destinations on your device and explains warning signs in plain language.",
      "features": [
        "URL validation",
        "Suspicious URL indicators",
        "URL structure analysis",
        "QR destination checking",
        "Understandable risk indicators",
        "Safety education"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "On your device (optional reputation check via server when connected)",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "phishing",
        "qr",
        "url",
        "link",
        "scam"
      ]
    },
    {
      "id": "photosafe",
      "name": "PhotoSafe",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "available",
      "url": "products/photosafe.html",
      "image": "assets/images/products/photosafe.svg",
      "tagline": "Remove hidden location and device details from photos before sharing.",
      "summary": "PhotoSafe inspects photo metadata (including GPS) and creates a verified clean copy — entirely in your browser.",
      "features": [
        "Image metadata inspection",
        "EXIF analysis",
        "GPS metadata identification",
        "Metadata removal",
        "Image reprocessing",
        "Processed image download",
        "Privacy recommendations"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "Entirely on your device",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "photo",
        "exif",
        "gps",
        "metadata",
        "privacy"
      ]
    },
    {
      "id": "cybercheck",
      "name": "CyberCheck",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "available",
      "url": "products/cybercheck.html",
      "image": "assets/images/products/cybercheck.svg",
      "tagline": "Understand your everyday security habits and what to improve first.",
      "summary": "A five-minute educational assessment with a personal security score and prioritised recommendations.",
      "features": [
        "Personal security questionnaire",
        "Password security awareness",
        "Device security awareness",
        "Account protection recommendations",
        "Phishing awareness",
        "Privacy assessment",
        "Personal security score",
        "Improvement recommendations"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "Entirely on your device",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "assessment",
        "quiz",
        "habits",
        "score",
        "passwords"
      ]
    },
    {
      "id": "scamcheck",
      "name": "ScamCheck India",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "early-access",
      "url": "products/scamcheck.html",
      "image": "assets/images/products/scamcheck.svg",
      "tagline": "Spot warning signs in suspicious messages and learn how Indian scams work.",
      "summary": "Paste a suspicious SMS, WhatsApp message or email to see common fraud indicators explained, plus official Indian reporting guidance.",
      "features": [
        "Suspicious message analysis",
        "Common scam awareness",
        "Fraud pattern education",
        "Suspicious communication indicators",
        "Reporting guidance",
        "Indian cybercrime reporting information",
        "Educational resources"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "Entirely on your device",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "scam",
        "fraud",
        "india",
        "sms",
        "whatsapp",
        "upi",
        "1930",
        "digital arrest"
      ]
    },
    {
      "id": "digital-footprint",
      "name": "Digital Footprint Checker",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "early-access",
      "url": "products/digital-footprint.html",
      "image": "assets/images/products/digital-footprint.svg",
      "tagline": "Understand what you share publicly and build a personal privacy plan.",
      "summary": "A guided self-review of your public information, social media settings and online accounts — with a personal improvement plan.",
      "features": [
        "Digital footprint awareness",
        "Public information exposure education",
        "Privacy checklist",
        "Online account exposure guidance",
        "Social media privacy recommendations",
        "Personal privacy improvement plan"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "Entirely on your device",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "privacy",
        "footprint",
        "social media",
        "exposure",
        "checklist"
      ]
    },
    {
      "id": "cyber-health-check",
      "name": "Personal Cyber Health Check",
      "division": "software",
      "divisionLabel": "Cybersecurity Software",
      "category": "software-tools",
      "categoryLabel": "Software Tools",
      "status": "early-access",
      "url": "products/cyber-health-check.html",
      "image": "assets/images/products/cyber-health-check.svg",
      "tagline": "A practical check-up of your devices, accounts, backups and recovery readiness.",
      "summary": "Work through concrete settings to verify on your own devices and accounts, then get a readiness score and an action plan.",
      "features": [
        "Device safety checklist",
        "Account security checklist",
        "Online privacy checklist",
        "Backup practices",
        "Recovery readiness",
        "Security recommendations"
      ],
      "platforms": [
        "Modern web browsers (desktop & mobile)"
      ],
      "processing": "Entirely on your device",
      "price": {
        "model": "free",
        "amount": 0,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "health check",
        "backup",
        "recovery",
        "devices",
        "checklist"
      ]
    },
    {
      "id": "filesafe",
      "name": "FileSafe",
      "division": "data-protection",
      "divisionLabel": "Personal Data Protection",
      "category": "data-protection",
      "categoryLabel": "Data Protection",
      "status": "in-development",
      "url": "products/filesafe.html",
      "image": "assets/images/products/filesafe.svg",
      "tagline": "Protect, verify and share your important files more safely.",
      "summary": "FileSafe is being designed to help you protect individual files. A free File Integrity Checker preview is available today.",
      "features": [
        "File integrity checking (preview available)",
        "File encryption (planned)",
        "Password-protected file access (planned)",
        "Secure file sharing (planned)",
        "File privacy education"
      ],
      "platforms": [
        "Integrity preview: modern web browsers",
        "Full product: to be confirmed"
      ],
      "processing": "Integrity preview: on your device",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "files",
        "encryption",
        "integrity",
        "sha-256",
        "checksum",
        "sharing"
      ]
    },
    {
      "id": "personal-file-vault",
      "name": "Personal File Vault",
      "division": "data-protection",
      "divisionLabel": "Personal Data Protection",
      "category": "data-protection",
      "categoryLabel": "Data Protection",
      "status": "in-development",
      "url": "products/personal-file-vault.html",
      "image": "assets/images/products/personal-file-vault.svg",
      "tagline": "A private, organised space for your most important documents.",
      "summary": "A planned personal vault for storing and organising sensitive documents with access control.",
      "features": [
        "Private file storage (planned)",
        "Document organisation (planned)",
        "Encrypted storage (planned)",
        "Access control (planned)",
        "Secure downloads (planned)",
        "Personal document management (planned)"
      ],
      "platforms": [
        "To be confirmed"
      ],
      "processing": "To be confirmed",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "vault",
        "documents",
        "storage",
        "id",
        "certificates"
      ]
    },
    {
      "id": "encryption-tools",
      "name": "Individual Data Encryption Tools",
      "division": "data-protection",
      "divisionLabel": "Personal Data Protection",
      "category": "encryption",
      "categoryLabel": "Encryption",
      "status": "in-development",
      "url": "products/encryption-tools.html",
      "image": "assets/images/products/encryption-tools.svg",
      "tagline": "Simple utilities to encrypt and decrypt your own files and folders.",
      "summary": "A planned family of local encryption utilities for files, folders and archives. Technical details will be published once finalised and reviewed.",
      "features": [
        "File encryption (planned)",
        "Folder encryption (planned)",
        "Password-protected archives (planned)",
        "Secure file decryption (planned)",
        "File integrity verification (planned)",
        "Secure sharing preparation (planned)"
      ],
      "platforms": [
        "To be confirmed"
      ],
      "processing": "Planned: on your device",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "encryption",
        "decrypt",
        "archive",
        "folder",
        "local"
      ]
    },
    {
      "id": "secure-wallet",
      "name": "Secure Wallet",
      "division": "data-protection",
      "divisionLabel": "Personal Data Protection",
      "category": "secure-wallet",
      "categoryLabel": "Secure Wallet",
      "status": "in-development",
      "url": "products/secure-wallet.html",
      "image": "assets/images/products/secure-wallet.svg",
      "tagline": "Keep important personal information organised and protected.",
      "summary": "A planned secure space for important personal information such as secure notes and document references. Final scope is still being defined.",
      "features": [
        "Secure storage of important information (planned)",
        "Protected document references (planned)",
        "Secure notes (planned)",
        "Sensitive information organisation (planned)",
        "Access protection (planned)"
      ],
      "platforms": [
        "To be confirmed"
      ],
      "processing": "To be confirmed (local and/or encrypted cloud under evaluation)",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "wallet",
        "notes",
        "secure",
        "information"
      ]
    },
    {
      "id": "home-cloud",
      "name": "Home Cloud",
      "division": "data-protection",
      "divisionLabel": "Personal Data Protection",
      "category": "personal-cloud",
      "categoryLabel": "Personal Cloud",
      "status": "in-development",
      "url": "products/home-cloud.html",
      "image": "assets/images/products/home-cloud.svg",
      "tagline": "Your own personal cloud — your files, at home, under your control.",
      "summary": "A planned personal cloud that lets you store, sync, back up and access your files across your devices, from a solution you control.",
      "features": [
        "Personal file storage (planned)",
        "Private file access (planned)",
        "File synchronisation (planned)",
        "Backup management (planned)",
        "Remote access (planned)",
        "Encrypted data storage (planned)",
        "Storage management (planned)"
      ],
      "platforms": [
        "To be confirmed"
      ],
      "processing": "To be confirmed",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "cloud",
        "nas",
        "backup",
        "sync",
        "storage",
        "home"
      ]
    },
    {
      "id": "security-keys",
      "name": "Security Keys",
      "division": "hardware",
      "divisionLabel": "Security Hardware",
      "category": "security-hardware",
      "categoryLabel": "Security Hardware",
      "status": "coming-soon",
      "url": "hardware/security-keys.html",
      "image": "assets/images/products/security-keys.svg",
      "tagline": "Phishing-resistant sign-in with a physical key.",
      "summary": "Hardware authentication keys add strong, phishing-resistant protection to supported accounts. Our catalogue is being prepared.",
      "features": [
        "Hardware authentication",
        "FIDO2 / WebAuthn standards",
        "USB and NFC connection types",
        "Passkey support (model-dependent)"
      ],
      "platforms": [
        "Varies by model — verified compatibility will be listed per product"
      ],
      "processing": "Not applicable (hardware)",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "fido2",
        "webauthn",
        "passkey",
        "2fa",
        "mfa",
        "usb",
        "nfc"
      ]
    },
    {
      "id": "usb-data-blockers",
      "name": "USB Data Blockers",
      "division": "hardware",
      "divisionLabel": "Security Hardware",
      "category": "security-hardware",
      "categoryLabel": "Security Hardware",
      "status": "coming-soon",
      "url": "hardware/usb-data-blockers.html",
      "image": "assets/images/products/usb-data-blockers.svg",
      "tagline": "Charge from unfamiliar USB ports without connecting data lines.",
      "summary": "Small adapters that pass power but not data, reducing unwanted data exchange when charging in public. Our catalogue is being prepared.",
      "features": [
        "Power-only connection",
        "Blocks USB data lines",
        "Travel-friendly",
        "Multiple connector types (model-dependent)"
      ],
      "platforms": [
        "Varies by model — verified compatibility will be listed per product"
      ],
      "processing": "Not applicable (hardware)",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "usb",
        "charging",
        "juice jacking",
        "travel",
        "airport"
      ]
    },
    {
      "id": "encrypted-drives",
      "name": "Encrypted USB Drives",
      "division": "hardware",
      "divisionLabel": "Security Hardware",
      "category": "security-hardware",
      "categoryLabel": "Security Hardware",
      "status": "coming-soon",
      "url": "hardware/encrypted-drives.html",
      "image": "assets/images/products/encrypted-drives.svg",
      "tagline": "Portable storage that protects your files if the drive is lost.",
      "summary": "Hardware-encrypted portable storage. We will list only manufacturer-verified security specifications. Our catalogue is being prepared.",
      "features": [
        "Hardware encryption (manufacturer-verified per product)",
        "PIN or password unlock (model-dependent)",
        "Range of capacities (per product)",
        "Portable storage"
      ],
      "platforms": [
        "Varies by model — verified compatibility will be listed per product"
      ],
      "processing": "Not applicable (hardware)",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "usb",
        "drive",
        "encrypted",
        "storage",
        "portable",
        "pendrive"
      ]
    },
    {
      "id": "privacy-accessories",
      "name": "Privacy Accessories",
      "division": "hardware",
      "divisionLabel": "Security Hardware",
      "category": "privacy-accessories",
      "categoryLabel": "Privacy Accessories",
      "status": "coming-soon",
      "url": "hardware/privacy-accessories.html",
      "image": "assets/images/products/privacy-accessories.svg",
      "tagline": "Simple physical protection for cameras, screens and ports.",
      "summary": "Webcam covers, privacy screen filters and USB security accessories. Our catalogue is being prepared.",
      "features": [
        "Webcam privacy covers",
        "Privacy screen filters",
        "USB security accessories",
        "Practical everyday privacy"
      ],
      "platforms": [
        "Varies by product — fit and compatibility will be listed per product"
      ],
      "processing": "Not applicable (hardware)",
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false,
      "sku": null,
      "inventory": null,
      "tags": [
        "webcam",
        "cover",
        "screen",
        "privacy filter",
        "accessories"
      ]
    }
  ],
  "hardwareItems": [],
  "bundles": [
    {
      "id": "personal-privacy-kit",
      "name": "Personal Privacy Kit",
      "status": "concept",
      "items": [],
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false
    },
    {
      "id": "secure-storage-kit",
      "name": "Secure Storage Kit",
      "status": "concept",
      "items": [],
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false
    },
    {
      "id": "digital-safety-starter-kit",
      "name": "Digital Safety Starter Kit",
      "status": "concept",
      "items": [],
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false
    },
    {
      "id": "travel-security-kit",
      "name": "Travel Security Kit",
      "status": "concept",
      "items": [],
      "price": {
        "model": "tba",
        "amount": null,
        "currency": "INR",
        "period": null
      },
      "purchasable": false
    }
  ]
};
