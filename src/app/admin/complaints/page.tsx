import { prisma } from "@/services/prisma";
import ComplaintReply from "@/components/ComplaintReply";

const ISSUE_LABELS: Record<string, string> = {
  DELIVERY_DELAY: "Delivery Delay",
  EXPIRED_PRODUCT: "Expired Product",
  WRONG_PRODUCT: "Wrong Product",
  MISSING_ITEM: "Missing Item",
  DAMAGED: "Damaged Product",
  PAYMENT: "Payment Issue",
};

export default async function AdminComplaintsPage() {
  const complaints = await prisma.complaint.findMany({
    include: { customer: { include: { user: true } }, order: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold mb-6">Customer Complaints ({complaints.length})</h2>
      {complaints.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-sm border text-center text-gray-500">No complaints yet</div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">{ISSUE_LABELS[c.issueType] ?? c.issueType}</p>
                  <p className="text-sm text-gray-500">
                    {c.customer.user.name} ({c.customer.user.email})
                    {c.order ? ` · Order #${c.order.orderNumber}` : ""}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(c.createdAt).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  c.status === "OPEN" ? "bg-orange-100 text-orange-700" :
                  c.status === "IN_PROGRESS" ? "bg-blue-100 text-blue-700" :
                  "bg-green-100 text-green-700"}`}>
                  {c.status.replace("_", " ")}
                </span>
              </div>
              <p className="text-sm bg-gray-50 p-3 rounded mb-3">{c.message}</p>
              {c.reply && (
                <div className="bg-emerald-50 p-3 rounded text-sm border-l-4 border-emerald-500 mb-3">
                  <p className="font-medium text-emerald-700 text-xs mb-1">Admin Reply:</p>
                  {c.reply}
                </div>
              )}
              <ComplaintReply complaintId={c.id} currentReply={c.reply} currentStatus={c.status} />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}