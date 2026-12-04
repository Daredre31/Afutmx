import { useState } from "react";
import { Avatar } from "../components/Avatar";
import { Button } from "../components/Button";
import { Modal } from "../components/Modal";
import { Spinner } from "../components/Spinner";
import { LogoutIcon } from "../components/icons";
import { useAuth } from "../features/auth/AuthContext";
import { usePwaInstall } from "../lib/usePwaInstall";

export function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { rep, logout } = useAuth();
  const { canInstall, install } = usePwaInstall();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await logout(); // clears the session; the route guard then sends her to the login page
  }

  return (
    <Modal open={open} onClose={onClose} title="Account">
      <div className="flex items-center gap-4">
        <Avatar name={rep?.name ?? ""} className="size-14 text-lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{rep?.name}</p>
          <p className="truncate text-sm text-brand-800/70">{rep?.email}</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {canInstall && (
          <Button variant="ghost" className="w-full" onClick={install}>
            Install app on this device
          </Button>
        )}
        <Button variant="danger" className="w-full" onClick={signOut} disabled={signingOut}>
          {signingOut ? <Spinner className="size-4 border-white/40 border-t-white" /> : <LogoutIcon className="size-5" />}
          Sign out
        </Button>
        <Button variant="ghost" className="w-full" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
