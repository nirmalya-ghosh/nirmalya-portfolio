import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Developer passkey sign-in is disabled. Use Google Sign-In or Biometric Face Unlock." },
    { status: 403 }
  );
}
