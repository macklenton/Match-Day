
import { Receipt } from "lucide-react";
import PaymentCard from "./PaymentCard";

export default function PaymentQueue({
  payments,
  busyPayment,
  queryResults,
  updateDraft,
  getDraft,
  onQueryStk,
  onMockPayment,
  onReconcile,
  onApprove,
  onReject,
}) {
  if (!payments || payments.length === 0) {
    return (
      <div className="bg-[#11151D] border border-[#262E3D] rounded-2xl p-12 text-center">
        <Receipt
          size={40}
          className="text-gray-600 mx-auto mb-4"
        />

        <h3 className="text-lg font-semibold text-white">
          No matching payments
        </h3>

        <p className="text-sm text-gray-500 mt-2">
          Try another search or status filter.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {payments.map((payment) => (
        <PaymentCard
          key={payment.paymentId}
          payment={payment}
          draft={getDraft(payment)}
          updateDraft={updateDraft}
          busy={busyPayment === payment.paymentId}
          queryResult={queryResults[payment.paymentId]}
          onQueryStk={onQueryStk}
          onMockPayment={onMockPayment}
          onReconcile={onReconcile}
          onApprove={onApprove}
          onReject={onReject}
        />
      ))}
    </section>
  );
}
