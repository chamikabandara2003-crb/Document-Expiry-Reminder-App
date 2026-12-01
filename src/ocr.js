import * as ImagePicker from 'expo-image-picker';
import { OCR_API_KEY } from './config';

export async function pickImage(fromCamera) {
  const permission = fromCamera
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const options = { mediaTypes: ['images'], quality: 0.3, base64: true };
  const result = fromCamera
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) return null;
  return result.assets[0].base64;
}

export async function recognizeText(base64) {
  const form = new FormData();
  form.append('apikey', OCR_API_KEY);
  form.append('base64Image', `data:image/jpeg;base64,${base64}`);
  form.append('language', 'eng');
  form.append('OCREngine', '2');
  form.append('scale', 'true');

  const response = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    body: form,
  });
  const json = await response.json();

  if (json.IsErroredOnProcessing) {
    const message = Array.isArray(json.ErrorMessage)
      ? json.ErrorMessage.join(' ')
      : String(json.ErrorMessage);
    throw new Error(message);
  }

  return (json.ParsedResults || []).map((r) => r.ParsedText).join('\n');
}