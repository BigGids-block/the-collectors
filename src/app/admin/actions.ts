"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { approve, reject } from "@/lib/store";
import { isAdmin, checkSecret, setAdminCookie } from "@/lib/auth";

export async function login(fd: FormData) {
  if (checkSecret(String(fd.get("secret") ?? ""))) { await setAdminCookie(); redirect("/admin"); }
  redirect("/admin?bad=1");
}
export async function decide(fd: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const id = String(fd.get("id") ?? "");
  if (fd.get("action") === "approve") await approve(id); else await reject(id);
  revalidatePath("/admin"); revalidatePath("/browse"); revalidatePath("/");
}
