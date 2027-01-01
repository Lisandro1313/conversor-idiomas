# Traductor en Vivo

A mobile app for conversations between two languages. Speak or type a phrase: the app translates it and reads it aloud. The interface is in Spanish.

![Translator, useful phrases and history](docs/capturas.png)

## Features

- **Two-way conversation:** one microphone per language, with automatic translation and speech.
- **Typing:** a live preview appears when you pause. Sending it adds it to the conversation.
- **12 languages:** Spanish, English, Portuguese, French, German, Italian, Japanese, Chinese, Korean, Russian, Arabic and Hindi.
- **Useful phrases** for greetings, emergencies, transport, restaurants, hotels and shopping.
- **History** of the last 50 translations. You can delete one, delete all, or turn saving off.

## Stack

React Native 0.81, Expo 54 and TypeScript. Voice input uses `expo-speech-recognition` and voice output uses `expo-speech`. Translations come from [MyMemory](https://mymemory.translated.net/doc/spec.php), which needs no key but has a daily limit.

## Running it

Requires Node 22.

```bash
npm install
npm run web            # in the browser
npx expo run:android   # on an emulator or phone (or: npx expo run:ios)
```

Speech recognition uses native code, so the app **does not run in Expo Go**. In the browser, voice input depends on browser support; typing always works.

## Tests

```bash
npm run typecheck
npm test
```

The translation service is simulated, so the tests never use the network. They cover out-of-order responses, timeouts, the daily limit, malformed responses and the history.

## How it works

```
src/
├── data/       languages, suggestions and voice error messages
├── services/   translation client, live preview, history, speech
├── hooks/      React wrappers for voice input and live preview
└── screens/    conversation, phrases, history and language picker
tests/
```

- The live preview waits 700 ms after the last key and cancels the previous request, so an old response never replaces a newer one.
- Translations are kept in memory while the app is open. Repeating a phrase does not use the daily limit again.
- Requests stop after 10 seconds. When the limit is reached, the app waits a minute before asking again.
- MyMemory accepts up to 500 **bytes** per request, so the length check counts bytes, not letters.

## Privacy

- Text is sent to MyMemory to be translated, **including the live preview while you type**. Avoid passwords and personal data.
- Audio is handled by the speech recognizer of the phone or browser, which may process it on its own servers.
- History stays on the device, unencrypted, and is left out of Android backups. You can turn it off in the History tab.
