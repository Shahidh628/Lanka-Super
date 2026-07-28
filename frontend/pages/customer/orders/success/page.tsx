import Link from "next/link";

type SearchParams = Promise<{ orderNumber?: string }>;

export default async function OrderSuccess({ searchParams }: { searchParams: SearchParams }) {
  const { orderNumber } = await searchParams;
  return (
    <main className="max-w-2xl mx-auto px-6 py-16 text-center">
      <div className="bg-white p-12 rounded-2xl shadow-sm border">
        <div className="w-20 h-20 mx-auto bg-emerald-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h1 className="text-3xl font-bold mb-2">Order Placed!</h1>
        <p className="text-gray-600 mb-2">Thank you for your order</p>
        {orderNumber && <p className="font-mono text-sm text-gray-500 mb-6">Order #{orderNumber}</p>}
        <div className="flex gap-3 justify-center">
          <Link href="/customer/orders" className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">View Orders</Link>
          <Link href="/customer/products" className="px-6 py-2 border border-emerald-600 text-emerald-700 rounded-lg hover:bg-emerald-50">Keep Shopping</Link>
        </div>
      </div>
    </main>
  );
}