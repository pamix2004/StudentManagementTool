// Address of the API gateway. Set EXPO_PUBLIC_API_URL in .env.local to override it.
// 10.0.2.2 is how the Android emulator reaches "localhost" of the computer it runs on.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://10.10.10.167:8080";
