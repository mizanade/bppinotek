import { NextResponse } from "next/server";

import { getDashboardStats } from "@/lib/dashboard";

export async function GET() {
  try {
    const data = await getDashboardStats();

    return NextResponse.json({
      data,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
