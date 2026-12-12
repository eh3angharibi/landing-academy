import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getAuthConfig, hasSession } from "../../content/auth";
import { readPublishedContent } from "../../content/database";
import { Editor, Login } from "./panel";
import styles from "./panel.module.css";

export const metadata = {
  title: "مدیریت محتوا",
  robots: { index: false, follow: false },
};

export default async function Admin() {
  const cookieStore = await cookies();
  const config = getAuthConfig();
  if (!config) notFound();
  const authenticated = hasSession(config, cookieStore.get(config.cookieName)?.value);

  return (
    <main className={styles.surface}>
      {authenticated ? <Editor published={readPublishedContent()} /> : <Login />}
    </main>
  );
}
