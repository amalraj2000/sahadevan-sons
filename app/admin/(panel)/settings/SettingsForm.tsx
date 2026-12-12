"use client";
import { useActionState } from "react";
import { saveSettingsAction } from "../../actions";
import { Field, Message, Submit } from "@/components/admin/ui";
import { paiseToInput } from "@/lib/money";
import type { StoreSettings } from "@/lib/products/types";

export function SettingsForm({ s }: { s: StoreSettings }) {
  const [state, action] = useActionState(saveSettingsAction, null);
  return (
    <form action={action} className="card space-y-3 p-4">
      <Field name="storeName" label="Shop display name *" state={state}><input id="storeName" name="storeName" className="input" defaultValue={s.storeName} required /></Field>
      <Field name="whatsappNumber" label="WhatsApp order number" state={state} hint="Digits only with country code, e.g. 919876543210. Orders are sent to this number.">
        <input id="whatsappNumber" name="whatsappNumber" inputMode="numeric" className="input" defaultValue={s.whatsappNumber ?? ""} />
      </Field>
      <Field name="contactPhone" label="Contact phone" state={state}><input id="contactPhone" name="contactPhone" type="tel" className="input" defaultValue={s.contactPhone ?? ""} /></Field>
      <Field name="address" label="Shop address" state={state}><textarea id="address" name="address" rows={2} className="input" defaultValue={s.address ?? ""} /></Field>
      <Field name="deliveryArea" label="Delivery service area" state={state}><input id="deliveryArea" name="deliveryArea" className="input" defaultValue={s.deliveryArea ?? ""} /></Field>
      <Field name="deliveryInstructions" label="Delivery instructions (shown at checkout)" state={state}><textarea id="deliveryInstructions" name="deliveryInstructions" rows={2} className="input" defaultValue={s.deliveryInstructions ?? ""} /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field name="deliveryCharge" label="Delivery charge (₹)" state={state} hint="Blank = no charge"><input id="deliveryCharge" name="deliveryCharge" inputMode="decimal" className="input" defaultValue={paiseToInput(s.deliveryChargePaise)} /></Field>
        <Field name="minimumOrder" label="Minimum order (₹)" state={state} hint="Blank = no minimum"><input id="minimumOrder" name="minimumOrder" inputMode="decimal" className="input" defaultValue={paiseToInput(s.minimumOrderPaise)} /></Field>
        <Field name="currencySymbol" label="Currency symbol" state={state}><input id="currencySymbol" name="currencySymbol" className="input" defaultValue={s.currencySymbol} maxLength={4} /></Field>
      </div>
      <Message state={state} />
      <Submit>Save settings</Submit>
    </form>
  );
}
