export const VOICES = [
  { id: "en-US-AriaNeural", label: "Aria", accent: "US", gender: "Female" },
  { id: "en-US-GuyNeural", label: "Guy", accent: "US", gender: "Male" },
  { id: "en-US-JennyNeural", label: "Jenny", accent: "US", gender: "Female" },
  { id: "en-US-AvaNeural", label: "Ava", accent: "US", gender: "Female" },
  { id: "en-US-ChristopherNeural", label: "Christopher", accent: "US", gender: "Male" },
  { id: "en-GB-SoniaNeural", label: "Sonia", accent: "UK", gender: "Female" },
  { id: "en-GB-RyanNeural", label: "Ryan", accent: "UK", gender: "Male" },
  { id: "en-AU-NatashaNeural", label: "Natasha", accent: "AU", gender: "Female" },
  { id: "en-IN-NeerjaNeural", label: "Neerja", accent: "IN", gender: "Female" },
  { id: "en-IN-PrabhatNeural", label: "Prabhat", accent: "IN", gender: "Male" },
] as const;

export type VoiceId = (typeof VOICES)[number]["id"];

export function isVoiceId(value: string): value is VoiceId {
  return VOICES.some((voice) => voice.id === value);
}
