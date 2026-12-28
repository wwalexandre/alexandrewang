# Motor de transcrição sem internet

- **O que é:** TinyASR, com o Silero VAD (voz) e o tinylid (idioma). Roda dentro do navegador, sem rede.
- **Código-fonte:** https://github.com/dkaraush/tinyasr, commit `39021c5372df3d311c9968583c60331e03ab097b`
- **Modelos:** https://huggingface.co/TelegramMessenger/TinyASR
- **Licença:** GPL-3.0 ou mais nova (LICENSE.txt). Silero VAD: MIT. Os dados de treino são do YODAS (CC BY 3.0).
- **O que mudou aqui:** nada nos binários, só o nome. `ouvinte.js` foi escrito para este site e segue a mesma licença.

| Arquivo aqui | Nome original |
|---|---|
| `fala-7f2dcfcf.bin` | `models/en-es-it-pt.tzf.gz` |
| `voz-4f4fd094.bin` | `models/silero_vad.onnx.gz` |
| `idioma-40237963.bin` | `models/tinylid.bin.gz` |
| `motor-feaf674f.wasm` | `web/tinyasr.wasm` |
| `motor-rapido-02f5b68c.wasm` | `web/tinyasr-relaxed.wasm` |

O número no nome é o começo do SHA-256. A página confere o arquivo inteiro antes de guardar.
