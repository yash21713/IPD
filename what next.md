# JanSathi development handoff

JanSathi is a local banking education demo for underbanked communities. The app uses React and Vite, Express, SQLite, Ollama, and local voice models. Work in the `IPD` checkout. The repository owner requested committing and pushing completed stages directly to `main`.

## Start the app

Use Node.js 22.13 or newer and start Ollama before testing open-ended questions.

```sh
npm ci
ollama pull gemma3:4b
npm run setup:voice
npm run setup:regional-voices
npm run build
npm start
```

Open [JanSathi on localhost](http://127.0.0.1:4173/). Run `npm test` for the regression suite. See [README.md](README.md) for the dev server and [.env.example](.env.example) for overrides. Voice models, test databases, and the staff access code live in the ignored `.runtime/` directory. The checkout includes an original research notebook with an embedded Firecrawl credential. Use a fresh environment variable for live search and keep credentials out of commits.

## What works

| Stage | Implementation and verification |
| --- | --- |
| Live grounding | `server/research.js` checks IBJA gold quotes, the RBI policy repo rate, and supported deposit pages. It uses optional Brave Search or Firecrawl for broader retrieval, with recent public headlines and links as the key-free fallback. Confirmed live gold, RBI, and India Post PPF answers. |
| Demo banking | `server/bank.js` and `src/BankDialog.jsx` provision a separate ₹25,000 demo account per browser. A transfer or bill payment requires review and a demo code before the SQLite ledger changes. Browser tests covered a wrong code, a successful payment, and persistence after reload. |
| Savings projections | `server/actions.js`, `shared/projection.js`, and `src/GrowthDialog.jsx` connect chat and the demo balance to fixed-deposit and monthly-savings charts. Browser-tested the ₹10,000 at 6% prompt and changes to the term and contributions. |
| Learning and offline access | The scheme finder and spoken safety quiz are in `src/LearningDialog.jsx`. A service worker and browser storage keep the last viewed demo passbook and deliberately saved scheme guides available offline. Browser-tested offline reload and saved audio playback. |
| Staff workflow | Help opens the demo support and staff dialogs. Staff can reply to requests and upload a PDF, review the extracted text, and publish it to the local keyword index. Browser-tested separate customer and staff sessions and a chat answer citing a published source. |
| Languages | Chat and common guides have eleven language options. Advanced tools have dedicated English, Hindi, and Marathi translations. The regional setup adds eight neural playback models and an Odia recognizer. Extra IndicConformer recognizers are optional for the other seven added languages. |

The staff login code is generated in `.runtime/staff-code.txt` on first start. Set `JANSATHI_STAFF_CODE` in `.env` to override it. Staff PDF imports cover selectable text on the first ten pages of PDFs up to 4 MB.

## Continue here

1. **Validate regional recognition with real speakers.** Run `npm run setup:regional-voices -- --indic-asr` to install the seven additional recognizers. Initial synthetic-clip checks exposed mixed-script or missing Whisper output for Gujarati, Bengali, and Telugu. Check the optional recognizers against consented speech samples, including mixed-language questions, money amounts, names, background noise, and entry-level phones. Record results per language before claiming recognition quality.
2. **Finish localization across tools.** The newer locales have translations for core chat controls and common guides. Carry the same locales into the demo bank, projections, learning, and support flows. Check font fallback, input handling for native digits, and screen-reader output.
3. **Broaden live grounding.** Check source relevance, effective dates, and units before returning figures. Add fixtures for stale rates, weekends, specific gold purities, and requests for one bank’s product. Exercise the optional search providers with configured credentials and keep the published-source fallback usable when a provider is unavailable.
4. **Exercise failure and recovery flows.** Cover a payment losing connectivity after confirmation, an expired review, a failed voice capture, and an offline reload after a build update. Test that a retry never posts the same payment twice. Add route-level tests for staff authorization and document publish or unpublish.
5. **Close the broader report gaps.** The demo uses a spoken confirmation phrase and a displayed demo code. Voice biometrics, independent OTP delivery, state-specific eligibility checks, OCR for scanned documents, and production privacy and accessibility validation still need separate work. Keep bank operations within the dummy ledger during development.

## Quick acceptance prompts

- “What is the price of gold today?” should give a dated quote with an IBJA link, or a source link if the quote cannot be verified.
- “Send 500 rupees to Ramesh” should open a prefilled demo payment. The balance changes only after verification.
- “How will ₹10,000 grow in an FD at 6%?” should open the calculator with both values filled.
- “Which government scheme can farmers apply for?” should link to the farm-filtered scheme finder.
- “I need human help” should open an opt-in request to the local demo staff.
