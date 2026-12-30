// Adapted from tinyasr web demo for Port (Apache-2.0)
const MODELS = [
  { file: "en-ru-uk.tzf", name: "English, Russian, Ukrainian", langs: ["en", "ru", "uk"], mb: 33.4 },
  { file: "en-es-it-pt.tzf", name: "Spanish, Italian, Portuguese", langs: ["es", "it", "pt"], mb: 32.2 },
  { file: "uz.tzf", name: "Uzbek", langs: ["uz-Latn", "uz-Latin-Russian", "uz-Cyrl"], mb: 34.2 },
  // Persian v2 (TZF7, tinyasr 9: Zapformer c6 NO LSTM, ZWNJ-preserving + colloquial Neyshekar + native English code-switching)
  { file: "fa.tzf", name: "Persian", langs: ["fa"], mb: 35.8 },
  { file: "en-km.tzf", name: "Khmer", langs: ["km"], mb: 30.1 },
  // Arabic (TZF7, tinyasr 7: per-dialect decoder + ultra-soft VAD thresholds 0.10 / 0.06); English / French words inside
  { file: "ar.tzf", name: "Arabic (standard + 11 dialects)", langs: ["ar", "ar-EG", "ar-Levantine", "ar-Gulf", "ar-IQ", "ar-MA", "ar-DZ", "ar-TN", "ar-LY", "ar-SD", "ar-YE", "ar-MR"], mb: 31.3 },
  // Indonesian + Malay (TZF4: the code also sets the decoder, so each is written its own way: karena / kerana); English words inside kept
  { file: "id-ms.tzf", name: "Indonesian, Malay", langs: ["id", "ms"], mb: 31.3 },
  // French + German (TZF5, tinyasr 5: no English block, so each language keeps to its own pieces); English words and brands inside kept
  { file: "fr-de.tzf", name: "French, German", langs: ["fr", "de"], mb: 32.3 },
  // Chinese (TZF6, tinyasr 6: one timed unit per character, its own sentence ends 。？！): Simplified (zh-Hans) and Traditional
  // (zh-Hant) from the same audio, the words as said; English words inside kept
  { file: "zh.tzf", name: "Chinese (Simplified, Traditional)", langs: ["zh-Hans", "zh-Hant"], mb: 37.2 },
  // Turkish + Azerbaijani (TZF4: per-language decoder, so each keeps its own orthography and conventions); English words inside kept
  { file: "tr-az.tzf", name: "Turkish, Azerbaijani", langs: ["tr", "az"], mb: 31.3 },
  // Hindi + Marathi + Urdu (TZF6: 5 codes — hi/mr with inline English & ".", hi-Deva/mr-Deva pure Devanagari with "।", ur Nastaliq with "۔" & inline English)
  { file: "hi-mr-ur.tzf", name: "Hindi, Marathi, Urdu", langs: ["hi", "hi-Deva", "mr", "mr-Deva", "ur"], mb: 31.8 },
  // Polish + Czech + Slovak (TZF6: strict per-language diacritic isolation via own.json + Central European quotes/ITN + inline English tech/brands)
  { file: "pl-cs-sk.tzf", name: "Polish, Czech, Slovak", langs: ["pl", "cs", "sk"], mb: 31.8 },
  // South Slavic (TZF7, tinyasr 9: Zapformer c6 NO LSTM, strict per-code script/diacritic isolation + dual-script Serbian Cyrillic/Latin)
  { file: "bg-sr-hr-bs-sl-mk.tzf", name: "Bulgarian, Serbian, Croatian, Bosnian, Slovenian, Macedonian", langs: ["bg", "sr", "sr_latn", "hr", "bs", "sl", "mk"], mb: 35.8 },
  // Korean (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Hangul + inline English tech/brands + ITN)
  { file: "ko.tzf", name: "Korean", langs: ["ko"], mb: 36.0 },
  // Vietnamese (TZF7, tinyasr 9: Zapformer c6 NO LSTM, full diacritics + native English code-switching + ITN)
  { file: "vi.tzf", name: "Vietnamese", langs: ["vi"], mb: 35.1 },
  // Germanic (TZF7, tinyasr 9: Zapformer c6 NO LSTM, dual Norwegian Bokmål/Nynorsk + strict diacritic isolation + native English CS)
  { file: "nl-sv-no-da-is-af.tzf", name: "Dutch, Swedish, Norwegian, Danish, Icelandic, Afrikaans", langs: ["nl", "sv", "no-Bokmål", "no-Nynorsk", "da", "is", "af"], mb: 36.5 },
  // Japanese (TZF7, tinyasr 9: Zapformer c6 NO LSTM, 3 writing systems: Standard, Pure Hiragana, Pure Katakana + native English CS)
  { file: "ja.tzf", name: "Japanese (Standard, Hiragana, Katakana)", langs: ["ja", "ja-Hira", "ja-Kana"], mb: 37.0 },
  // Hebrew (TZF7, tinyasr 9: Zapformer c6 NO LSTM, unvocalized Modern Hebrew + native English CS + ITN)
  { file: "he.tzf", name: "Hebrew", langs: ["he"], mb: 36.1 },
  // Kazakh + Kyrgyz (TZF7, tinyasr 9: Zapformer c6 NO LSTM, strict Cyrillic isolation + native Russian & English code-switching)
  { file: "kk-ky.tzf", name: "Kazakh, Kyrgyz", langs: ["kk", "ky"], mb: 36.0 },
  // Thai + Lao (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Thai & Lao scripts + native English code-switching)
  { file: "th-lo.tzf", name: "Thai, Lao", langs: ["th", "lo"], mb: 35.1 },
  // Burmese (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Myanmar script + native English code-switching)
  { file: "my.tzf", name: "Burmese", langs: ["my"], mb: 34.2 },
  // East Indic + Sinhala (TZF7, tinyasr 9: Zapformer c6 NO LSTM, 6 scripts: Gujarati, Bengali, Gurmukhi, Sinhala, Odia, Assamese + native English CS)
  { file: "gu-bn-pa-si-or-as.tzf", name: "Gujarati, Bengali, Punjabi, Sinhala, Odia, Assamese", langs: ["gu", "bn", "pa", "si", "or", "as"], mb: 36.5 },
  // Dravidian (TZF7, tinyasr 9: Zapformer c6 NO LSTM, 4 scripts: Tamil, Telugu, Kannada, Malayalam + native English CS)
  { file: "ta-te-kn-ml.tzf", name: "Tamil, Telugu, Kannada, Malayalam", langs: ["ta", "te", "kn", "ml"], mb: 37.0 },
  // Uralic (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Hungarian, Finnish, Estonian + native English CS)
  { file: "hu-fi-et.tzf", name: "Hungarian, Finnish, Estonian", langs: ["hu", "fi", "et"], mb: 36.2 },
  // Romanian + Albanian (TZF7, tinyasr 9: Zapformer c6 NO LSTM, strict per-language blocks + native English CS)
  { file: "ro-sq.tzf", name: "Romanian, Albanian", langs: ["ro", "sq"], mb: 35.1 },
  // Greek (TZF7, tinyasr 9: Zapformer c6 NO LSTM, full monotonic Greek + final sigma + native English CS)
  { file: "el.tzf", name: "Greek", langs: ["el"], mb: 34.2 },
  // Georgian + Armenian (TZF7, tinyasr 9: Zapformer c6 NO LSTM, strict per-language blocks + GigaAM-Multi-v2 labels + native English CS)
  { file: "ka-hy.tzf", name: "Georgian, Armenian", langs: ["ka", "hy"], mb: 35.1 },
  // Cantonese (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Traditional HK Cantonese + colloquial + formal + native English CS)
  { file: "yue.tzf", name: "Cantonese", langs: ["yue"], mb: 37.9 },
  // Baltic (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Lithuanian + Latvian + native English CS)
  { file: "lt-lv.tzf", name: "Lithuanian, Latvian", langs: ["lt", "lv"], mb: 35.1 },
  // Kurdish (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Kurmanji Hawar Latin + Sorani Arabic + native English CS)
  { file: "ku.tzf", name: "Kurdish (Kurmanji, Sorani)", langs: ["ku-Kurmanji", "ku-Sorani"], mb: 35.1 },
  // Tatar + Bashkir (TZF7, tinyasr 9: Zapformer c6 NO LSTM, strict Cyrillic isolation + GigaAM-Multi-v2 labels + Russian & English CS)
  { file: "tt-ba.tzf", name: "Tatar, Bashkir", langs: ["tt", "ba"], mb: 36.0 },
  // Mongolian (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Cyrillic ө/ү + English & Russian CS)
  { file: "mn.tzf", name: "Mongolian", langs: ["mn"], mb: 35.0 },
  // Tajik (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Cyrillic ғ/ӣ/қ/ӯ/ҳ/ҷ + Russian & English CS)
  { file: "tg.tzf", name: "Tajik", langs: ["tg"], mb: 35.0 },
  // Turkmen (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Latin ä/ç/ž/ň/ö/ş/ü/ý + Russian & English CS)
  { file: "tk.tzf", name: "Turkmen", langs: ["tk"], mb: 35.0 },
  // Amharic (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Ge'ez fidel + Ethiopic punctuation + native English CS)
  { file: "am.tzf", name: "Amharic", langs: ["am"], mb: 35.0 },
  // Belarusian (TZF7, tinyasr 9: Zapformer c6 NO LSTM, Cyrillic ў/і/ё + Russian & English CS)
  { file: "be.tzf", name: "Belarusian", langs: ["be"], mb: 35.1 },
  // Bengali (TZF7, tinyasr 9: Zapformer c6 NO LSTM, dedicated 3.3k h SraVaani+OmiKhan+Gemma4 + native English CS)
  { file: "bn.tzf", name: "Bengali", langs: ["bn"], mb: 34.2 },
];
