"use client";

import { useState } from "react";
import { TextInput } from "@/components/Form";
import { useCreateVendor } from "@/features/jobwork/queries";
import { ApiError } from "@/lib/api-client";

export function AddVendorForm() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const createVendor = useCreateVendor();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await createVendor.mutateAsync({ name, contact, phone, address });
      setName("");
      setContact("");
      setPhone("");
      setAddress("");
    } catch (error) {
      setErr(error instanceof ApiError ? error.message : "Failed");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2 text-sm">
      <TextInput value={name} onChange={setName} placeholder="Vendor name" required monospace={false} />
      <TextInput value={contact} onChange={setContact} placeholder="Contact person" monospace={false} />
      <TextInput type="tel" value={phone} onChange={setPhone} placeholder="Phone" monospace={false} />
      <TextInput value={address} onChange={setAddress} placeholder="Address" monospace={false} />
      {err && <div className="text-xs text-red-600">{err}</div>}
      <button className="btn-primary w-full text-xs" disabled={createVendor.isPending}>
        {createVendor.isPending ? "Saving..." : "Add vendor"}
      </button>
    </form>
  );
}
