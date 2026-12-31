# Changelog

## 0.2.0 (2026-12-31)

- **Finds debit and credit card numbers** (`IN_CARD`): 16 digits, or 15 for American Express, with a correct check digit. Works in the Python library, web API, Presidio plug-in, website and ChatGPT extension 0.1.6.
- Expiry dates and CVVs are not found.

## ChatGPT extension 0.1.5

- Copying now gives your real values in more cases, including when the page handles the copy event itself.

## 0.1.0 (2026-12-29)

The first version.

- **Finds 8 types of Indian IDs** in English, Hinglish and Hindi text: Aadhaar, PAN, UPI ID, phone, GSTIN, IFSC, voter ID and bank account.
- **Three masking modes:** tokens that can be turned back into the real values, full masking, and last 4 characters.
- **Python library** with no dependencies, and a command-line tool, `dpdp-shield`.
- **Presidio plug-in** that adds all 8 detectors to Microsoft Presidio.
- **Web API** with a Dockerfile, and a public demo for made-up numbers.
- **Website** with a demo that runs in the browser, a developer guide and a privacy page.
- **ChatGPT extension** for Chrome (its own version is 0.1.4), added by hand from a zip file.
- **Benchmark** on made-up messages, compared with Presidio: 93.4% of IDs found, with 95.9% precision. The test is small; see the README.

It misses some IDs and does not find names, addresses, emails or card numbers. Using it does not make anyone DPDP compliant.
