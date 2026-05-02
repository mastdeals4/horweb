import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
  const { profile, refreshProfile, user } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(profile?.name ?? "");
      setPhone(profile?.phone ?? "");
      setCity(profile?.city ?? "");
      setGstNumber(profile?.gst_number ?? "");
    }
  }, [open, profile]);

  async function handleSave() {
    if (!user?.email) return;
    setSaving(true);

    const { error } = await supabase
      .from("user_profiles")
      .update({
        name: name.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || null,
        gst_number: gstNumber.trim() || null,
      })
      .eq("email", user.email);

    setSaving(false);

    if (error) {
      const isMissingColumn =
        error.message?.toLowerCase().includes("column") ||
        error.code === "42703" ||
        error.code === "PGRST204";
      toast({
        title: isMissingColumn ? "Backend setup required" : "Could not save",
        description: isMissingColumn
          ? "Profile fields aren't ready in the database yet. Please ask your admin to add the required columns to user_profiles."
          : error.message,
        variant: "destructive",
      });
      return;
    }

    await refreshProfile();
    toast({ title: "Profile updated", description: "Your details have been saved." });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-edit-profile">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl text-heer-text">Edit Profile</DialogTitle>
          <DialogDescription className="font-body text-heer-muted">
            Update your contact details below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name" className="font-accent text-heer-text">Full Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              data-testid="input-edit-name"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-phone" className="font-accent text-heer-text">Phone</Label>
            <Input
              id="profile-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              data-testid="input-edit-phone"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-city" className="font-accent text-heer-text">City</Label>
            <Input
              id="profile-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Your city"
              data-testid="input-edit-city"
            />
          </div>

          {(profile?.customer_type === "B2B" || profile?.role === "B2B") && (
            <div className="space-y-1.5">
              <Label htmlFor="profile-gst" className="font-accent text-heer-text">GST Number</Label>
              <Input
                id="profile-gst"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                placeholder="22AAAAA0000A1Z5"
                maxLength={15}
                data-testid="input-edit-gst"
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            data-testid="button-cancel-edit"
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving} data-testid="button-save-profile">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
