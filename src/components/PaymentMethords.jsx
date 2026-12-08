import { useEffect, useState } from "react";
import {
  CreditCard,
  Smartphone,
  Wallet,
  Plus,
  Pencil,
  Trash2,
  Check,
  ShieldCheck,
  Landmark,
} from "lucide-react";
import BackButtonUser from "./ui/BackButtonUser";
import { CreatePanel } from "./ui/CreatePanel";
import { EditPanel } from "./ui/EditPanel";
import ConfirmProvider from "./ui/ConfirmProvider";
import { Button } from "./ui/Button";
import {
  bankSchema,
  cardCreateSchema,
  cardEditSchema,
  upiSchema,
  walletCreateSchema,
  walletEditSchema,
} from "../validation/paymentSchema";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import ErrorFallback from "./ui/ErrorFallback";
import CartLoading from "./ui/CartLoading";
import { useToastError } from "../hooks/useToastError";
import {
  addPaymentMethod,
  clearPaymentMethodError,
  fetchPaymentMethods,
  removePaymentMethod,
  setDefaultPaymentMethod,
  updatePaymentMethod,
} from "../redux/slice/paymentMethodSlice";

/* ---------- sections shown on the page ---------- */
const PAYMENT_SECTIONS = [
  {
    type: "card",
    title: "Cards",
    icon: CreditCard,
    addLabel: "Add card",
    emptyMessage: "No cards saved yet.",
  },
  {
    type: "upi",
    title: "UPI",
    icon: Smartphone,
    addLabel: "Add UPI ID",
    emptyMessage: "No UPI IDs saved yet.",
  },
  {
    type: "wallet",
    title: "Wallets",
    icon: Wallet,
    addLabel: "Link wallet",
    emptyMessage: "No wallets linked yet.",
  },
  {
    type: "netBanking",
    title: "Net Banking",
    icon: Landmark,
    addLabel: "Link net banking",
    emptyMessage: "No bank attached yet.",
  },
];

const iconByType = {
  card: CreditCard,
  upi: Smartphone,
  wallet: Wallet,
  netBanking: Landmark,
};

/* ---------- text shown on each method card ---------- */
const getMethodTitle = (method) => {
  if (method.type === "card") return `${method.brand} •••• ${method.last4}`;
  if (method.type === "upi") return method.nickname || method.upiId;
  if (method.type === "netBanking") return method.bank;
  return method.provider;
};

const getMethodSubtitle = (method) => {
  if (method.type === "card") {
    return `${method.nameOnCard} · Expires ${method.expiry}`;
  }
  if (method.type === "upi") return method.nickname ? method.upiId : "UPI ID";
  if (method.type === "netBanking") return "Net banking";
  return `Linked to ${method.phone}`;
};

/* ---------- form fields ---------- */
const defaultMethodField = {
  name: "isDefault",
  label: "Default method",
  type: "checkbox",
  checkboxLabel: "Use this as my default payment method",
  span: "full",
  default: false,
};

const cardNumberField = {
  name: "cardNumber",
  label: "Card number",
  type: "text",
  span: "full",
  required: true,
  placeholder: "eg : (1234 5678 9012 3456)",
};

const nameOnCardField = {
  name: "nameOnCard",
  label: "Name on card",
  type: "text",
  span: "full",
  required: true,
};

const expiryField = {
  name: "expiry",
  label: "Expiry (MM/YY)",
  type: "text",
  required: true,
  placeholder: "08/28",
};

const phoneField = {
  name: "phone",
  label: "Mobile number",
  type: "tel",
  span: "full",
  required: true,
};

const upiFields = [
  {
    name: "upiId",
    label: "UPI ID",
    type: "text",
    span: "full",
    required: true,
    placeholder: "name@bank",
  },
  {
    name: "nickname",
    label: "Nickname",
    type: "text",
    span: "full",
    placeholder: "Optional, e.g. Personal UPI",
  },
  defaultMethodField,
];

const WALLET_NAMES = ["Paytm", "PhonePe", "Amazon Pay", "Mobikwik"];

const walletField = {
  name: "provider",
  label: "Wallet",
  type: "select",
  span: "full",
  required: true,
  placeholder: "Select a wallet",
  options: WALLET_NAMES.map((walletName) => ({
    label: walletName,
    value: walletName,
  })),
};

const BANK_NAMES = [
  "SBI",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak",
  "Federal Bank",
];
const bankField = {
  name: "bank",
  label: "Bank",
  type: "select",
  span: "full",
  required: true,
  placeholder: "Select your bank",
  options: BANK_NAMES.map((bankName) => ({
    label: bankName,
    value: bankName,
  })),
};

/* ---------- add / edit panel settings ---------- */
const CREATE_PANEL_SETTINGS = {
  card: {
    title: "Add a card",
    subtitle: "We only save the last 4 digits. Your CVV is never stored.",
    submitLabel: "Save card",
    fields: [cardNumberField, nameOnCardField, expiryField, defaultMethodField],
    schema: cardCreateSchema,
  },
  upi: {
    title: "Add a UPI ID",
    subtitle: "Pay quickly with your UPI app.",
    submitLabel: "Save UPI ID",
    fields: upiFields,
    schema: upiSchema,
  },
  wallet: {
    title: "Link a wallet",
    subtitle: "Choose a wallet and the mobile number linked to it.",
    submitLabel: "Link wallet",
    fields: [walletField, phoneField, defaultMethodField],
    schema: walletCreateSchema,
  },
  netBanking: {
    title: "Link net banking",
    subtitle: "Choose the bank you use for net banking.",
    submitLabel: "Link bank",
    fields: [bankField, defaultMethodField],
    schema: bankSchema,
  },
};

const EDIT_PANEL_SETTINGS = {
  card: {
    title: "Edit card",
    fields: [nameOnCardField, expiryField, defaultMethodField],
    schema: cardEditSchema,
    getInitialValues: (method) => ({
      nameOnCard: method.nameOnCard,
      expiry: method.expiry,
      isDefault: method.isDefault,
    }),
  },
  upi: {
    title: "Edit UPI ID",
    fields: upiFields,
    schema: upiSchema,
    getInitialValues: (method) => ({
      upiId: method.upiId,
      nickname: method.nickname,
      isDefault: method.isDefault,
    }),
  },
  wallet: {
    title: "Edit wallet",
    fields: [phoneField, defaultMethodField],
    schema: walletEditSchema,
    getInitialValues: (method) => ({
      phone: method.phone,
      isDefault: method.isDefault,
    }),
  },
  netBanking: {
    title: "Edit net banking",
    fields: [bankField, defaultMethodField],
    schema: bankSchema,
    getInitialValues: (method) => ({
      bank: method.bank,
      isDefault: method.isDefault,
    }),
  },
};

/* ---------- one saved payment method ---------- */
function MethodCard({ method, onEdit, onRemove, onSetDefault }) {
  const MethodIcon = iconByType[method.type];

  return (
    <article
      className={`rounded-2xl border bg-white p-5 transition sm:p-6 ${
        method.isDefault
          ? "border-black"
          : "border-black/15 hover:border-black/60"
      }`}
    >
      <div className="flex gap-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-black">
          <MethodIcon className="h-5 w-5" strokeWidth={1.7} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-bold">{getMethodTitle(method)}</h3>
            {method.isDefault && (
              <span className="flex items-center gap-1 rounded-full bg-black px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Check className="h-3 w-3" /> Default
              </span>
            )}
            {method.isExpired && (
              <span className="rounded-full border border-black px-2.5 py-0.5 text-[11px] font-semibold">
                Expired
              </span>
            )}
          </div>
          <p className="mt-1 break-all text-sm text-neutral-600">
            {getMethodSubtitle(method)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-black/10 pt-4 sm:pl-[60px]">
        <Button onClick={onEdit} className="w-fit shadow-none">
          <Pencil className="h-3 w-3" /> Edit
        </Button>
        <Button
          onClick={onRemove}
          className="w-fit text-red-500 shadow-none"
          variant="secondary"
        >
          <Trash2 className="h-3 w-3" /> Remove
        </Button>
        {!method.isDefault && !method.isExpired && (
          <button
            onClick={onSetDefault}
            className="ml-auto text-xs font-semibold underline underline-offset-4 hover:opacity-60"
          >
            Set as default
          </button>
        )}
      </div>
    </article>
  );
}

export default function PaymentMethods() {
  // add panel (the type is kept after closing so the panel doesn't change while it animates out)
  const [createType, setCreateType] = useState("card");
  const [isCreatePanelOpen, setIsCreatePanelOpen] = useState(false);

  // edit panel
  const [editingMethodId, setEditingMethodId] = useState(null);
  const [isEditPanelOpen, setIsEditPanelOpen] = useState(false);

  // remove confirmation
  const [methodToRemove, setMethodToRemove] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const dispatch = useDispatch();
  const {
    paymentMethods,
    isPaymentMethodsFetched,
    paymentMethodsError,
    paymentMethodsErrorStatus,
    paymentMethodError,
  } = useSelector((state) => state.paymentMethod);

  const loadPaymentMethods = () => dispatch(fetchPaymentMethods());

  useEffect(() => {
    dispatch(fetchPaymentMethods());
    // clear leftover errors so they don't toast again when the page is reopened
    return () => {
      dispatch(clearPaymentMethodError());
    };
  }, [dispatch]);

  // toast for add / edit / remove / set default errors
  // (the list error is handled by ErrorFallback, which has its own toast)
  useToastError({
    errorMessage: paymentMethodError,
    fallbackErrorMessage: "Something went wrong with your payment method",
  });

  const methodBeingEdited = paymentMethods.find(
    (method) => method.id === editingMethodId,
  );
  const createSettings = CREATE_PANEL_SETTINGS[createType];
  const editSettings = EDIT_PANEL_SETTINGS[methodBeingEdited?.type ?? "card"];

  const openCreatePanel = (type) => {
    setCreateType(type);
    setIsCreatePanelOpen(true);
  };

  const openEditPanel = (method) => {
    setEditingMethodId(method.id);
    setIsEditPanelOpen(true);
  };

  const openRemoveConfirm = (method) => {
    setMethodToRemove(method);
    setIsConfirmOpen(true);
  };

  // runs a thunk, toasts the success message, returns true on success
  // (errors are toasted by useToastError)
  const runAction = async (action) => {
    try {
      const result = await dispatch(action).unwrap();
      if (result?.message) toast.success(result.message);
      return true;
    } catch {
      return false;
    }
  };

  const handleCreate = async (values) => {
    const isSaved = await runAction(
      addPaymentMethod({ values: { ...values, type: createType } }),
    );
    if (isSaved) setIsCreatePanelOpen(false);
  };

  const handleEdit = async (values) => {
    const isSaved = await runAction(
      updatePaymentMethod({ methodId: editingMethodId, values }),
    );
    if (isSaved) setIsEditPanelOpen(false);
  };

  const handleRemove = async (isConfirmed) => {
    setIsConfirmOpen(false);
    if (!isConfirmed || !methodToRemove) return;
    await runAction(removePaymentMethod(methodToRemove.id));
  };

  const handleSetDefault = (method) =>
    runAction(setDefaultPaymentMethod(method.id));

  return (
    <div className="relative min-h-screen bg-white text-black">
      {/* spacer for the fixed navbar */}
      <div className="h-20 w-full" />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-1 sm:px-6">
        <BackButtonUser variant="secondary" />

        {!isPaymentMethodsFetched && (
          <div className="flex items-center justify-center w-full h-[80vh] ">
            <CartLoading />
          </div>
        )}

        {isPaymentMethodsFetched && paymentMethodsError && (
          <ErrorFallback
            loading={!isPaymentMethodsFetched}
            error={paymentMethodsError}
            statusCode={paymentMethodsErrorStatus}
            onRetry={loadPaymentMethods}
          />
        )}

        {isPaymentMethodsFetched && !paymentMethodsError && (
          <>
            <header className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight">
                Payment Methods
              </h1>
              <p className="mt-1 text-sm text-neutral-500">
                Save your cards, UPI IDs and wallets for faster checkout.
              </p>
            </header>
            <div className="space-y-10">
              {PAYMENT_SECTIONS.map((section) => {
                const SectionIcon = section.icon;
                const methodsInSection = paymentMethods.filter(
                  (method) => method.type === section.type,
                );

                return (
                  <section key={section.type}>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest">
                        <SectionIcon className="h-4 w-4" /> {section.title}
                      </h2>
                      <Button
                        onClick={() => openCreatePanel(section.type)}
                        className="w-fit"
                      >
                        <Plus className="h-3.5 w-3.5" /> {section.addLabel}
                      </Button>
                    </div>

                    <div className="space-y-4">
                      {methodsInSection.map((method) => (
                        <MethodCard
                          key={method.id}
                          method={method}
                          onEdit={() => openEditPanel(method)}
                          onRemove={() => openRemoveConfirm(method)}
                          onSetDefault={() => handleSetDefault(method)}
                        />
                      ))}

                      {methodsInSection.length === 0 && (
                        <div className="rounded-2xl border-2 border-dashed border-black/30 px-6 py-8 text-center text-sm text-neutral-500">
                          {section.emptyMessage}
                        </div>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>

            <p className="mt-10 flex items-start gap-2 text-xs text-neutral-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              Your payment details are encrypted. We never store your full card
              number or CVV.
            </p>
          </>
        )}
      </main>

      <CreatePanel
        variant="user"
        open={isCreatePanelOpen}
        onClose={() => setIsCreatePanelOpen(false)}
        title={createSettings.title}
        subtitle={createSettings.subtitle}
        fields={createSettings.fields}
        validationSchema={createSettings.schema}
        submitLabel={createSettings.submitLabel}
        onSubmit={handleCreate}
      />

      <EditPanel
        variant="user"
        open={isEditPanelOpen}
        onClose={() => setIsEditPanelOpen(false)}
        title={editSettings.title}
        subtitle={
          methodBeingEdited ? getMethodTitle(methodBeingEdited) : undefined
        }
        fields={editSettings.fields}
        initialValues={
          methodBeingEdited
            ? editSettings.getInitialValues(methodBeingEdited)
            : {}
        }
        validationSchema={editSettings.schema}
        submitLabel="Save changes"
        onSubmit={handleEdit}
      />

      <ConfirmProvider
        variant="user"
        open={isConfirmOpen}
        setOpen={setIsConfirmOpen}
        onResult={handleRemove}
      >
        Are you sure you want to remove{" "}
        {methodToRemove ? getMethodTitle(methodToRemove) : "this method"}?
      </ConfirmProvider>
    </div>
  );
}
