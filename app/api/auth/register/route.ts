import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "A valid JSON object is required." },
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;
    const accountType = input.accountType ?? "patient";
    if (accountType !== "patient" && accountType !== "provider") {
      return NextResponse.json(
        { error: "Choose a patient or provider account." },
        { status: 400 },
      );
    }

    const name = typeof input.name === "string" ? input.name.trim() : "";

    const email =
      typeof input.email === "string" ? input.email.trim().toLowerCase() : "";

    const password = typeof input.password === "string" ? input.password : "";

    const phone = typeof input.phone === "string" ? input.phone.trim() : null;

    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { error: "Name must be between 2 and 100 characters." },
        { status: 400 },
      );
    }

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json(
        { error: "Use at least 8 characters and at most 72 UTF-8 bytes." },
        { status: 400 },
      );
    }

    if (phone && phone.length > 30) {
      return NextResponse.json(
        { error: "Phone number is too long." },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const passwordHash = await hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        passwordHash,
        role: accountType === "provider" ? "PROVIDER" : "PATIENT",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    await createSession(user.id);

    return NextResponse.json(
      {
        data: { user },
        message: "Account created successfully.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    console.error("Registration error:", error);

    return NextResponse.json(
      { error: "Unable to create your account." },
      { status: 500 },
    );
  }
}
