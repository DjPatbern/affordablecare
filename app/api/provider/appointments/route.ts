import { NextResponse } from "next/server";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const allowedStatuses = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export async function GET(request: Request) {
  await connection();
  try {
    // 1. Authenticate the current user.
    const provider = await getCurrentUser();

    if (!provider) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: "UNAUTHORIZED",
            message: "Please log in to view provider appointments.",
          },
          meta: null,
        },
        { status: 401 },
      );
    }

    // 2. Confirm that the user has the PROVIDER role.
    if (provider.role !== "PROVIDER") {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: "FORBIDDEN",
            message: "Only providers can access this endpoint.",
          },
          meta: null,
        },
        { status: 403 },
      );
    }

    // 3. Read and validate pagination and status filters.
    const { searchParams } = new URL(request.url);

    const pageValue = searchParams.get("page") ?? "1";
    const limitValue = searchParams.get("limit") ?? "10";
    const status = searchParams.get("status");

    if (!/^\d+$/.test(pageValue) || !/^\d+$/.test(limitValue)) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: "INVALID_PAGINATION",
            message: "Page and limit must be positive integers.",
          },
          meta: null,
        },
        { status: 400 },
      );
    }

    const page = Number(pageValue);
    const limit = Number(limitValue);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 50 ||
      !Number.isSafeInteger((page - 1) * limit)
    ) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: "INVALID_PAGINATION",
            message:
              "Page must be positive and limit must be between 1 and 50.",
          },
          meta: null,
        },
        { status: 400 },
      );
    }

    if (
      status !== null &&
      !allowedStatuses.includes(status as (typeof allowedStatuses)[number])
    ) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: "INVALID_STATUS",
            message: "The requested appointment status is invalid.",
          },
          meta: null,
        },
        { status: 400 },
      );
    }

    // 4. Restrict results to clinics where this provider is a member.
    const where = {
      service: {
        clinic: {
          memberships: {
            some: {
              userId: provider.id,
            },
          },
        },
      },
      ...(status ? { status: status as (typeof allowedStatuses)[number] } : {}),
    };

    // 5. Retrieve appointments and total count.
    const [appointments, total] = await prisma.$transaction([
      prisma.appointment.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          patient: {
            select: {
              id: true,
              name: true,
            },
          },
          service: {
            select: {
              id: true,
              name: true,
              category: true,
              durationMinutes: true,
              clinic: {
                select: {
                  id: true,
                  name: true,
                  timezone: true,
                },
              },
            },
          },
          slot: {
            select: {
              id: true,
              startsAt: true,
              endsAt: true,
              status: true,
            },
          },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    // 6. Return the results using the shared API response structure.
    return NextResponse.json({
      data: appointments,
      error: null,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(
      "GET /api/provider/appointments failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return NextResponse.json(
      {
        data: null,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to retrieve provider appointments.",
        },
        meta: null,
      },
      { status: 500 },
    );
  }
}
