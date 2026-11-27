"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useParentMode } from "@/context/ParentModeContext";
import { createClient } from "@/lib/supabase/client";
import "./account-page.css";

export default function AccountPage() {
  const { mode, loading: modeLoading } = useParentMode();
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState(null);
  const [devices, setDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(true);
  const [deleteStep, setDeleteStep] = useState("idle"); // idle | confirm | deleting
  const [deleteText, setDeleteText] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const isParent = mode === "parent";

  useEffect(() => {
    if (modeLoading) return;
    if (!isParent) {
      router.push("/login");
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });

    fetch("/api/family/saved-data")
      .then((res) => res.json())
      .then((result) => setDevices(result.devices || []))
      .finally(() => setLoadingDevices(false));
  }, [modeLoading, isParent]);

  async function handleDeleteAccount() {
    setDeleteError("");
    setDeleteStep("deleting");
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDeleteError(data.error || "Couldn't delete your account. Please try again.");
        setDeleteStep("confirm");
        return;
      }
      await supabase.auth.signOut();
      router.push("/");
    } catch {
      setDeleteError("Couldn't reach the server. Check your connection and try again.");
      setDeleteStep("confirm");
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (modeLoading || !isParent) return null;

  return (
    <main className="account-page">
      <h1 className="account-page__title">My Account</h1>

            <section id="tour-account-signed-in" className="account-page__section">
        <h2>Signed in as</h2>
        <p>{email || "…"}</p>
        <button type="button" onClick={handleSignOut}>
          Sign Out
        </button>
      </section>

            <section id="tour-account-devices" className="account-page__section">
        <h2>Paired Devices &amp; Saved Data</h2>
        {loadingDevices ? (
          <p>Loading…</p>
        ) : devices.length === 0 ? (
          <p>No devices paired yet.</p>
        ) : (
          <ul className="account-page__device-list">
            {devices.map((device) => (
              <li key={device.id} className="account-page__device">
                <div className="account-page__device-header">
                  <span className="account-page__device-name">{device.deviceName}</span>
                  <span className="account-page__device-meta">
                    Last active {new Date(device.lastSeenAt).toLocaleDateString()}
                  </span>
                </div>

                {device.savedTemplates.length === 0 ? (
                  <p className="account-page__no-saved">
                    Nothing saved specifically for this device yet.
                  </p>
                ) : (
                  <ul className="account-page__saved-list">
                    {device.savedTemplates.map((template) => (
                      <li key={template.categoryId} className="account-page__saved-item">
                        <a href={`/category/${template.categoryId}`}>{template.categoryName}</a>
                        <span className="account-page__saved-meta">
                          Updated {new Date(template.updatedAt).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="account-page__hint">
          To pair a new device, go to <a href="/settings">Settings</a>.
        </p>
      </section>

      <section className="account-page__section account-page__delete">
        <h2>Delete My Account</h2>
        <p>
          This permanently deletes your login. If no other parent, caregiver or
          teacher shares your account, it also deletes your saved schedules,
          emergency information and paired devices. This can&apos;t be undone.
        </p>
        {deleteStep === "idle" ? (
          <button type="button" onClick={() => setDeleteStep("confirm")}>
            Delete My Account
          </button>
        ) : (
          <>
            <label htmlFor="delete-confirm">Type DELETE to confirm</label>
            <input
              id="delete-confirm"
              type="text"
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              autoComplete="off"
            />
            {deleteError && <p role="alert">{deleteError}</p>}
            <button
              type="button"
              className="account-page__delete-button"
              onClick={handleDeleteAccount}
              disabled={deleteText.trim().toUpperCase() !== "DELETE" || deleteStep === "deleting"}
            >
              {deleteStep === "deleting" ? "Deleting…" : "Permanently Delete My Account"}
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteStep("idle");
                setDeleteText("");
                setDeleteError("");
              }}
            >
              Cancel
            </button>
          </>
        )}
      </section>
    </main>
  );
}