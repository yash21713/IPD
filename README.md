# JanSathi

JanSathi is a voice-enabled banking guide for underbanked communities in India. Chat and common banking guides are available in English, Hindi, Marathi, Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Punjabi, and Odia. Advanced tools have dedicated English, Hindi and Marathi translations.

## Run locally

Use Node.js 22.13 or newer. Install and launch [Ollama](https://ollama.com/download) for open-ended questions and conversational follow-ups.

```sh
npm ci
ollama pull gemma3:4b
npm run setup:voice
npm run setup:regional-voices
npm run build
npm start
```

Open [JanSathi on localhost](http://127.0.0.1:4173). Choose a language, speak or type a question, and select **Listen** on a reply. Voice input puts an editable transcript in the message box before you send it.

The base voice setup downloads about 910 MB of model files once. On Windows x64 it also installs Whisper's command-line tool in the project runtime directory. On other platforms install [whisper.cpp](https://github.com/ggml-org/whisper.cpp) and put `whisper-cli` on your PATH before starting the server. The regional setup downloads about 1.1 GB for the eight added playback languages and the separate Odia recognizer. To install the optional IndicConformer recognizers for the other seven added languages, run `npm run setup:regional-voices -- --indic-asr`. This adds about 1.4 GB. Those seven languages use Whisper until their optional models are installed. You can skip voice setup for a text-only run.

For microphone access use localhost or HTTPS and grant access in the browser. If the preview or device blocks your microphone, open the same URL in Chrome or Edge. The error message also offers a short audio-file upload.

## Development

Keep the API running on port 4173 and run `npm run dev` in a second terminal for Vite's development server. Run `npm test` for the API and audio regression checks. See [.env.example](.env.example) for overrides.

Speech recognition runs on the application host with [Whisper](https://github.com/ggml-org/whisper.cpp). Playback uses [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) for English and Hindi and [Bol TTS](https://huggingface.co/shreyask/bol-tts-marathi-onnx) for Marathi. No API key is required. The app keeps the chat in the open tab and deletes temporary microphone files after transcription.

Odia recognition uses [AI4Bharat IndicConformer’s ONNX export](https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx). The added voices use Meta MMS checkpoints in [iTantra’s ONNX export](https://huggingface.co/sriram09764/itantra-tts-onnx) and the [Punjabi ONNX export](https://huggingface.co/naklitechie/mms-tts-pa-ONNX). Their upstream model terms apply, including the MMS noncommercial licence. Model weights stay outside Git.

The guided topics continue to work when Ollama is unavailable. JanSathi checks live gold, policy and deposit rates against their publishers' pages. Other current questions use recent results from selected publishers, or Brave Search or Firecrawl when configured in `.env`. When a current figure cannot be confirmed, the app offers links to check.

## Demo bank

Every browser gets a sample savings account with ₹25,000 in pretend money. Review the payee and exact amount, then enter the six-digit demo code shown in the app to post a transfer or bill payment. The optional spoken confirmation is a practice step. The code is displayed in the app for demonstration, and JanSathi never asks for a real PIN or OTP. The local SQLite ledger lives at `.runtime/jansathi.sqlite` by default.

Ask “How will ₹10,000 grow in an FD at 6%?” to open a prefilled projection. Tap a bar to see the estimated balance at that point. The calculator also accepts a demo balance or your own starting amount and can show the effect of adding money monthly. Projections stay in the tab.

Open **Government schemes** to narrow the guides by goal and, for retirement, by age band. Each guide has playback and an official link. The **Safety quiz** is available from the scheme finder, Help, or by asking the assistant for a quiz.

After opening the demo bank online, the browser can show its last synced passbook on localhost or HTTPS if the server or connection goes offline. Offline passbook access is read-only. Use **Save offline** on a scheme to save the text and available spoken audio on that device. **Saved guides** lets you replay cached audio or use the browser's print dialog to save a PDF.

### Demo help desk

Open **Help → Ask demo staff** to leave a request and see replies in the same browser. The customer decides what to send. Staff can update the request status and respond from **Help → Staff workspace**. The local login code is generated in `.runtime/staff-code.txt` on first start. You can override it with `JANSATHI_STAFF_CODE` in `.env`.

Staff can paste reference text or import text from the first ten pages of a PDF up to 4 MB. Review the text and add its official link before publishing. Published references are searched locally by keyword, and the assistant can cite them. PDF files and scanned-page images are not retained.
