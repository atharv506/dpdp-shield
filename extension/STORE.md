# Chrome Web Store listing

Text to paste into the developer dashboard. Upload the zip made by `npm run zip`.

**Name:** DPDP Shield for ChatGPT

**Summary:** Masks Aadhaar, PAN, UPI, phone and bank details when you press send, and shows the real values in the reply.

**Description:**

You type a message in ChatGPT as usual. When you press send, DPDP Shield replaces the Indian IDs it finds with tokens like <IN_PAN_1>. ChatGPT gets the tokens; you still see your real values in the chat.

- Finds Aadhaar, PAN, UPI ID, phone, GSTIN, IFSC, voter ID and bank account numbers
- Works in English, Hinglish and Hindi
- Runs in your browser: your text is not sent to us
- Press "Show what ChatGPT got" to check exactly what was sent
- If a message cannot be masked, it is not sent

Please know: it can miss some IDs. It covers typed text only, not files, photos or voice. It does not make anyone DPDP compliant. It is not made by or connected to OpenAI.

**Category:** Tools. **Language:** English.

**Privacy policy:** https://dpdp-shield-demo.onrender.com/privacy/

**Single purpose:** Mask Indian personal IDs in messages typed into ChatGPT.

**Why it needs `storage`:** To keep the token-to-value list in memory for the browser session, and to save the on/off setting and token counters.

**Why it needs chatgpt.com:** To mask the message in the text box before it is sent, and to show real values in the replies.

**Remote code:** No.

**Data use:** It handles "Personally identifiable information" and "Personal communications" (and "Financial and payment information" for bank and UPI details) on the user's device only. Not sold, not shared, not used for anything else.

**Still to make:** at least one 1280x800 screenshot, using made-up numbers.
