# 🌐 Traductor en Vivo

App móvil para conversar entre dos idiomas: hablás, la app traduce y lee la traducción en voz alta.

![Traductor, frases útiles e historial](docs/capturas.png)

## Qué hace

- **Conversación por voz:** un micrófono por idioma, con traducción y lectura automáticas.
- **12 idiomas:** español, inglés, portugués, francés, alemán, italiano, japonés, chino, coreano, ruso, árabe e hindi.
- **Frases útiles** para saludos, emergencias, transporte, restaurante, hotel y compras.
- **Sugerencias** para seguir la charla.
- **Historial** de las últimas 50 traducciones.

## Tecnologías

React Native 0.81, Expo 54, TypeScript, `@react-native-voice/voice` para reconocer la voz y `expo-speech` para leerla. Traduce con [MyMemory](https://mymemory.translated.net/doc/spec.php), que no necesita clave pero tiene un límite diario de uso.

## Cómo correrla

El reconocimiento de voz usa código nativo, así que **no funciona en Expo Go**. Hay que compilar la app en un emulador o teléfono:

```bash
npm install
npx expo run:android   # o: npx expo run:ios
```

## Estructura

```
src/
├── data/      idiomas, traducción y sugerencias
├── hooks/     reconocimiento de voz
└── screens/   Conversación, Frases útiles, Historial y selector de idioma
```
