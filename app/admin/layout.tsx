import { cookies } from "next/headers";
import crypto from "crypto";
import { redirect } from "next/navigation";
import AdminHeader from "../components/UI/adminHeader";

import prisma from "@/app/lib/prisma";

import LogoutButton from "./components/LogoutButton";
import AdminBar from "./components/AdminBar";

async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  if (!token) {
    return null;
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  const session = await prisma.adminSession.findUnique({
    where: {
      tokenHash,
    },
    include: {
      admin: true,
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date()) {
    return null;
  }

  if (!session.admin.active) {
    return null;
  }

  return {
    token,
    admin: session.admin,
  };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // Немає валідної адмінської сесії —
  // відправляємо на сторінку входу.
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen">
      <AdminHeader/>
      <AdminBar />
      <main className="w-full">
        {children}

      </main>
    </div>
  );
}