import { getAuthUser } from "@/app/api/utils/sql";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return Response.json(
        { user: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();

    if (token) {
      try {
        const cookieStore = await cookies();
        cookieStore.set("pos_session", token, {
          httpOnly: false,
          secure: true,
          sameSite: "none",
          maxAge: 30 * 24 * 60 * 60,
          path: "/",
        });
      } catch {}
    }

    return Response.json(
      {
        user: {
          id: user.numericId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          secondLastName: user.secondLastName,
          birthDate: user.birthDate,
          businessName: user.businessName,
          businessType: user.businessType,
          role: user.role,
          subscriptionStatus: user.subscriptionStatus,
          planCode: user.planCode,
          planName: user.planName,
          billingCycle: user.billingCycle,
          trialEndsAt: user.trialEndsAt,
          planExpiresAt: user.planExpiresAt,
          daysLeft: user.daysLeft,
          isExpired: user.isExpired,
          maxBranches: user.maxBranches,
          canSwitchSector: user.canSwitchSector,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error en me:", error);
    return Response.json({ user: null });
  }
}