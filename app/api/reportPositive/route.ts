import { NextResponse } from "next/server";
import crypto from "crypto";

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || "12345678901234567890123456789012"; // 32 chars
const IV_LENGTH = 16;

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
        const { encryptedTokens } = await request.json();

        if (!encryptedTokens || !Array.isArray(encryptedTokens)) {
            return NextResponse.json({ error: "Missing encryptedTokens array" }, { status: 400 });
        }

        const decryptedTokens: string[] = [];

        encryptedTokens.forEach(token => {
            try {
                const decrypted = decrypt(token);
                decryptedTokens.push(decrypted);
            } catch (e) {
                console.error("Error decrypting token:", e);
            }
        });

        return NextResponse.json({ success: true, tokens: decryptedTokens });

    } catch (error) {
        console.error("Error reporting positive:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
