"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/form/Dialog";
import { Button } from "@/components/form/CustomButton";
import { Input } from "@/components/form/Input";
import { Label } from "@/components/form/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/form/Select";
import { inventoryMgmtService } from "@/app/dashboard/inventory-dashboard/services/inventoryMgmtService";
import { InventoryItem } from "../../types/sales";
import { SALES_SOURCES } from "../../constants/salesConstants";

export type CreateOrderPayload = {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  source: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postcode: string;
  country: string;
  items: { name: string; quantity: number; price: number }[];
};

interface CreateOrderDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateOrderPayload) => Promise<void> | void;
}

export function CreateOrderDialog({
  open,
  onClose,
  onCreate,
}: CreateOrderDialogProps) {
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [source, setSource] = useState("website");
  const [paymentStatus, setPaymentStatus] = useState("Pending");
  const [fulfillmentStatus, setFulfillmentStatus] = useState("Pending");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [items, setItems] = useState<
    { name: string; quantity: number; price: number }[]
  >([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCustomerName("");
    setCustomerEmail("");
    setCustomerPhone("");
    setSource("website");
    setPaymentStatus("Pending");
    setFulfillmentStatus("Pending");
    setAddressLine1("");
    setCity("");
    setPostcode("");
    setItems([]);
    setSelectedProductId("");
    setQty(1);
    setError("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        setInventoryLoading(true);
        const page = await inventoryMgmtService.getProducts({
          page: 1,
          limit: 100,
        });
        if (cancelled) return;
        setInventoryItems(
          (page.data || []).map((p: any) => ({
            id: String(p.id || p._id),
            name: p.name,
            sku: p.sku || "",
            category: p.category || "General",
            price: Number(p.unitCost ?? p.price ?? 0),
            stock: Number(p.availableQty ?? p.stockQty ?? 0),
          })),
        );
      } catch {
        if (!cancelled) setInventoryItems([]);
      } finally {
        if (!cancelled) setInventoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const selectedProduct = useMemo(
    () => inventoryItems.find((p) => p.id === selectedProductId) || null,
    [inventoryItems, selectedProductId],
  );

  const total = items.reduce((s, i) => s + i.quantity * i.price, 0);

  const addItem = () => {
    if (!selectedProduct) return;
    const quantity = Math.max(1, qty);
    setItems((prev) => {
      const existing = prev.find((i) => i.name === selectedProduct.name);
      if (existing) {
        return prev.map((i) =>
          i.name === selectedProduct.name
            ? { ...i, quantity: i.quantity + quantity }
            : i,
        );
      }
      return [
        ...prev,
        {
          name: selectedProduct.name,
          quantity,
          price: selectedProduct.price,
        },
      ];
    });
    setSelectedProductId("");
    setQty(1);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setError("");
    if (!customerName.trim() || !customerEmail.trim()) {
      setError("Customer name and email are required");
      return;
    }
    if (!items.length) {
      setError("Add at least one item");
      return;
    }
    try {
      setSaving(true);
      await onCreate({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        source,
        paymentStatus,
        fulfillmentStatus,
        addressLine1: addressLine1.trim() || "Address pending",
        city: city.trim() || "Unknown",
        postcode: postcode.trim() || "N/A",
        country: "United Kingdom",
        items,
      });
      onClose();
    } catch (e: any) {
      setError(e?.message || "Failed to create order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create Order</DialogTitle>
          <DialogDescription>
            Add a sales order. Stats refresh after save.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label className="mb-1 text-xs">Customer name</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full name"
              />
            </div>
            <div>
              <Label className="mb-1 text-xs">Email</Label>
              <Input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@email.com"
              />
            </div>
            <div>
              <Label className="mb-1 text-xs">Phone</Label>
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="07..."
              />
            </div>
            <div>
              <Label className="mb-1 text-xs">Source</Label>
              <Select value={source} onValueChange={setSource}>
                <SelectTrigger>
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  {SALES_SOURCES.filter((s) => s.value !== "all").map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1 text-xs">Payment</Label>
              <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Paid">Paid</SelectItem>
                  <SelectItem value="Failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1 text-xs">Fulfillment</Label>
              <Select
                value={fulfillmentStatus}
                onValueChange={setFulfillmentStatus}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Processing">Processing</SelectItem>
                  <SelectItem value="Packed">Packed</SelectItem>
                  <SelectItem value="Shipped">Shipped</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Label className="mb-1 text-xs">Address line</Label>
              <Input
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Street address"
              />
            </div>
            <div>
              <Label className="mb-1 text-xs">City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div>
              <Label className="mb-1 text-xs">Postcode</Label>
              <Input
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-800">Items</p>
            {inventoryLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading products…
              </div>
            ) : (
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <Label className="mb-1 text-xs">Product</Label>
                  <Select
                    value={selectedProductId}
                    onValueChange={setSelectedProductId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose product…" />
                    </SelectTrigger>
                    <SelectContent>
                      {inventoryItems.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} — £{p.price.toFixed(2)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-24">
                  <Label className="mb-1 text-xs">Qty</Label>
                  <Input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) =>
                      setQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                  />
                </div>
                <Button
                  type="button"
                  onClick={addItem}
                  disabled={!selectedProduct}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            )}

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <span>
                    {item.quantity}× {item.name} · £
                    {(item.quantity * item.price).toFixed(2)}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeItem(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {!items.length ? (
                <p className="text-xs text-slate-400">No items yet</p>
              ) : null}
            </div>

            <div className="mt-3 flex justify-between border-t pt-3 text-sm font-semibold">
              <span>Total</span>
              <span className="text-indigo-600">£{total.toFixed(2)}</span>
            </div>
          </div>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving} className="gap-2">
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Create Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
