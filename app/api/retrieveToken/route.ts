import { NextResponse } from "next/server";
import crypto from "crypto";

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || "12345678901234567890123456789012"; // 32 chars

function decrypt(text: string) {
    const textParts = text.split(":");
    const iv = Buffer.from(textParts.shift()!, "hex");
    const encryptedText = Buffer.from(textParts.join(":"), "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", Buffer.from(ENCRYPTION_KEY), iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
}

export async function POST(request: Request) {
    try {
        const { encryptedToken } = await request.json();

        if (!encryptedToken) {
            return NextResponse.json({ error: "Missing encryptedToken" }, { status: 400 });
        }

        const decryptedToken = decrypt(encryptedToken);

        return NextResponse.json({ success: true, token: decryptedToken });

    } catch (error) {
        console.error("Error retrieving token:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
