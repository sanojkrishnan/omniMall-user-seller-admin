import { useEffect, useState } from "react";
import { Package, RotateCcw } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Button } from "./ui/Button";
import BackButtonUser from "./ui/BackButtonUser";
import { CreatePanel } from "./ui/CreatePanel";
import ConfirmProvider from "./ui/ConfirmProvider";
import CartLoading from "./ui/CartLoading";
import ErrorFallback from "./ui/ErrorFallback";
import ReturnCard from "./ui/ReturnCard";
import OrderCard from "./ui/OrderCard";
import { returnOrderSchema } from "../validation/returnOrderSchema";
import { getErrorMessage } from "../utils/getErrorMessage.js";
import {
  cancelOrder,
  fetchOrders,
  returnOrder,
} from "../redux/slice/orderSlice";

/* ---------- constants ---------- */
const FILTERS = [
  "All",
  "Pending",
  "Confirmed",
  "Shipped",
  "Out For Delivery",
  "Delivered",
  "Cancelled",
];

// section order in the "All" view: pending, confirmed, shipped, delivered, cancelled
const GROUPS = FILTERS.filter((filter) => filter !== "All");

// full class strings so Tailwind can see them (no string-built class names)
const STATUS_STYLES = {
  pending: { dot: "bg-amber-500", border: "border-l-amber-500" },
  confirmed: { dot: "bg-sky-500", border: "border-l-sky-500" },
  shipped: { dot: "bg-blue-600", border: "border-l-blue-600" },
  "out for delivery": { dot: "bg-green-500", border: "border-l-green-500" },
  delivered: { dot: "bg-green-600", border: "border-l-green-600" },
  cancelled: { dot: "bg-red-500", border: "border-l-red-500" },
  returned: { dot: "bg-purple-500", border: "border-l-purple-500" },
  default: { dot: "bg-neutral-400", border: "border-l-neutral-400" },
};

const statusStyle = (status) =>
  STATUS_STYLES[status?.toLowerCase()] ?? STATUS_STYLES.default;

const isStatus = (order, status) =>
  order.status?.toLowerCase() === status.toLowerCase();

// single place that decides what counts as a return
const isReturned = (order) => isStatus(order, "returned");

// order (status "returned") -> the shape ReturnCard expects.
// itemName / amount come from the real order items; reason, resolution,
// requested and stage need the matching field names from your Order schema.
const toReturn = (o) => {
  const all = o.items ?? [];
  const flagged = all.filter((i) => i.returned);
  const items = flagged.length ? flagged : all;
  return {
    id: o.returnId ?? o.orderId,
    orderId: o.orderId,
    itemName: items.map((i) => i.name).join(", ") || `Order #${o.orderId}`,
    amount: items.reduce(
      (sum, i) => sum + (i.price ?? 0) * (i.quantity ?? 1),
      0,
    ),
    reason: o.returnReason ?? "—",
    resolution: o.returnResolution ?? "Refund",
    requested: o.returnedAt
      ? new Date(o.returnedAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "",
    stage: o.returnStage ?? 1,
  };
};

const RETURN_REASONS = [
  "Wrong size or fit",
  "Damaged or defective",
  "Not as described",
  "Received the wrong item",
  "Changed my mind",
].map((r) => ({ label: r, value: r }));

// "Item to return" is read-only: it just shows the product name(s) being returned
const buildReturnFields = (items) => [
  {
    name: "item",
    label: "Item to return",
    type: "text",
    span: "full",
    disabled: true,
    default: items.map((i) => i.name).join(", "),
  },
  {
    name: "reason",
    label: "Reason",
    type: "select",
    span: "full",
    required: true,
    placeholder: "Select a reason",
    options: RETURN_REASONS,
  },
  {
    name: "resolution",
    label: "What would you like?",
    type: "radio",
    span: "full",
    required: true,
    default: "Refund",
    options: [
      { label: "Refund", value: "Refund" },
      { label: "Exchange", value: "Exchange" },
    ],
  },
  {
    name: "comments",
    label: "Comments",
    type: "textarea",
    span: "full",
    rows: 3,
    placeholder: "Tell us more (optional)",
  },
];

/* ---------- page ---------- */
export default function OrdersReturns() {
  const dispatch = useDispatch();
  const [tab, setTab] = useState("orders"); // "orders" | "returns"
  const [filter, setFilter] = useState("All");

  const {
    orderList,
    isOrderListLoading,
    orderListError,
    orderListErrorStatus,
    isOrderLoading,
    orderError,
    orderErrorStatus,
  } = useSelector((state) => state.order);

  // returned orders live in the Returns tab, everything else in Orders
  const orders = orderList.filter((o) => !isReturned(o));
  const returns = orderList.filter(isReturned).map(toReturn);

  // cancel confirmation (target kept so the message stays stable while closing)
  const [cancelTarget, setCancelTarget] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // return request panel
  const [returnOrderId, setReturnOrderId] = useState(null);
  const [returnItem, setReturnItem] = useState(null); // null = whole order
  const [panelKey, setPanelKey] = useState(0); // fresh form on every open
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  function openReturn(order, item) {
    setReturnOrderId(order.orderId);
    // OrderCard calls handleReturn from onClick, so `item` may be a click
    // event; only accept a real order item.
    setReturnItem(item?.productId ? item : null);
    setPanelKey((k) => k + 1);
    setCreateOpen(true);
  }

  async function handleCancelResult(confirmed) {
    setConfirmOpen(false);
    if (!confirmed || !cancelTarget) return;

    try {
      const result = await dispatch(cancelOrder(cancelTarget.orderId)).unwrap();
      toast.success(result?.message ?? "Order cancelled successfully");
    } catch {
      // the rejected case already stores orderError
    }
  }

  const returnTarget = orderList.find((o) => o.orderId === returnOrderId);

  // the product(s) being returned: the picked item, else every item not yet returned
  const returnItems = returnTarget
    ? (returnItem ? [returnItem] : (returnTarget.items ?? [])).filter(
        (i) => !i.returned,
      )
    : [];

  async function handleCreateReturn(values) {
    if (!returnTarget || returnItems.length === 0) {
      toast.error("There are no items to return on this order");
      return;
    }
    const payload = {
      reason: values.reason,
      resolution: values.resolution,
      comments: values.comments ?? "",
      items: returnItems.map(({ productId, variant, quantity }) => ({
        productId,
        variant,
        quantity,
      })),
    };

    console.log("returnOrder payload", payload);

    try {
      const result = await dispatch(
        returnOrder({ orderId: returnTarget.orderId, values: payload }),
      ).unwrap();
      toast.success(result?.message ?? "Return requested successfully");
      setCreateOpen(false);
      setTab("returns"); // order becomes "returned" -> shows in Returns
    } catch (err) {
      toast.error(getErrorMessage(err) ?? "Order return failed");
    }
  }

  // loading: first fetch in flight
  if (isOrderListLoading || (isOrderLoading && orderList.length === 0)) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <div className="flex h-[80vh] w-full items-center justify-center">
          <CartLoading />
        </div>
      </div>
    );
  }

  // list failed to load
  if (orderListError) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <ErrorFallback
          loading={false}
          error={orderListError || orderError}
          statusCode={orderListErrorStatus || orderErrorStatus}
          onRetry={() => dispatch(fetchOrders())}
        />
      </div>
    );
  }

  const countOf = (f) =>
    f === "All" ? orders.length : orders.filter((o) => isStatus(o, f)).length;

  // sections: All -> pending, confirmed, shipped, delivered, cancelled (+ other);
  // a single filter -> just that section
  const known = GROUPS.map((g) => g.toLowerCase());
  const other = orders.filter((o) => !known.includes(o.status?.toLowerCase()));

  const sections = (
    filter === "All"
      ? [
          ...GROUPS.map((g) => ({
            title: g,
            orders: orders.filter((o) => isStatus(o, g)),
          })),
          { title: "Other", orders: other },
        ]
      : [
          {
            title: filter,
            orders: orders.filter((o) => isStatus(o, filter)),
          },
        ]
  ).filter((s) => s.orders.length > 0);

  const tabBtn = (key, label, count) => (
    <Button
      onClick={() => setTab(key)}
      className="w-fit shadow-none"
      variant="secondary"
    >
      {label} ({count})
    </Button>
  );

  return (
    <div className="relative min-h-screen bg-white text-black">
      {/* spacer for the fixed navbar */}
      <div className="h-20 w-full" />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-1 sm:px-6">
        <BackButtonUser variant="secondary" navigationPath="/user/profile" />

        <header className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">
            Orders &amp; Returns
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Track your orders, request returns and check refunds.
          </p>
        </header>

        {/* tabs */}
        <div className="mb-5 flex gap-2">
          {tabBtn("orders", "Orders", orders.length)}
          {tabBtn("returns", "Returns", returns.length)}
        </div>

        {tab === "orders" ? (
          <>
            {/* filters */}
            <div className="-mx-4 mb-5 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2 px-4 pb-1 sm:mx-0 sm:px-0">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`flex justify-center shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    filter === item
                      ? "border-black bg-black text-white"
                      : "border-black/25 hover:border-black"
                  }`}
                >
                  {item !== "All" && (
                    <span
                      className={`h-2 w-2 rounded-full ${statusStyle(item).dot}`}
                    />
                  )}
                  {item}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                      filter === item ? "bg-white/20" : "bg-black/[0.06]"
                    }`}
                  >
                    {countOf(item)}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-8">
              {sections.map((section) => (
                <section key={section.title}>
                  {/* section heading */}
                  <div className="mb-3 flex items-center gap-2 border-b border-black/10 pb-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        statusStyle(section.title).dot
                      }`}
                    />
                    <h2 className="text-lg font-bold tracking-tight">
                      {section.title}
                    </h2>
                    <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-xs font-semibold">
                      {section.orders.length}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {section.orders.map((o) => (
                      <div
                        key={o.orderId}
                        className={`rounded-2xl border-l-4 ${
                          statusStyle(o.status).border
                        }`}
                      >
                        <OrderCard
                          order={o}
                          handleCancel={() => {
                            setCancelTarget(o);
                            setConfirmOpen(true);
                          }}
                          handleReturn={(item) => openReturn(o, item)}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {sections.length === 0 && (
                <div className="rounded-2xl border-2 border-dashed border-black/30 px-6 py-14 text-center">
                  <Package className="mx-auto h-8 w-8 text-neutral-400" />
                  <p className="mt-3 font-semibold">
                    No {filter === "All" ? "" : filter.toLowerCase() + " "}
                    orders
                  </p>
                  <p className="mt-1 text-sm text-neutral-500">
                    Orders with this status will show up here.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {returns.map((r) => (
              <ReturnCard key={r.orderId} ret={r} />
            ))}

            {returns.length === 0 && (
              <div className="rounded-2xl border-2 border-dashed border-black/30 px-6 py-14 text-center">
                <RotateCcw className="mx-auto h-8 w-8 text-neutral-400" />
                <p className="mt-3 font-semibold">No returns yet</p>
                <p className="mt-1 text-sm text-neutral-500">
                  Delivered orders can be returned from the Orders tab.
                </p>
                <Button
                  className="mx-auto mt-5 w-fit"
                  onClick={() => setTab("orders")}
                >
                  View orders
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      <CreatePanel
        key={panelKey}
        variant="user"
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Return items"
        subtitle={returnTarget ? `Order #${returnTarget.orderId}` : undefined}
        fields={buildReturnFields(returnItems)}
        validationSchema={returnOrderSchema}
        submitLabel="Request return"
        onSubmit={handleCreateReturn}
      />

      <ConfirmProvider
        variant="user"
        open={confirmOpen}
        setOpen={setConfirmOpen}
        onResult={handleCancelResult}
      >
        Are you sure you want to cancel order #{cancelTarget?.orderId}? This
        can't be undone.
      </ConfirmProvider>
    </div>
  );
}
