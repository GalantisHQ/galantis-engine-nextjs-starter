import { Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { OrderUpdatesForm } from '@/components/order-updates-form'
import { findOrder, isTheirs, WORDS } from '@/lib/order-updates/orders'
import { orderShipped } from '@/lib/order-updates/updates'

type Props = { searchParams: Promise<{ order?: string | string[] }> }

export default function OrderUpdatesPage({ searchParams }: Props) {
  return (
    <main className="mx-auto grid w-full max-w-sm gap-6 px-6 py-16">
      <Suspense><OrderUpdates searchParams={searchParams} /></Suspense>
    </main>
  )
}

async function OrderUpdates({ searchParams }: Props) {
  const ref = String((await searchParams).order ?? '1001')
  const order = (await isTheirs(ref)) ? await findOrder(ref) : null
  if (!order) return <h1 className="text-2xl font-semibold">We do not know this order</h1>
  return (
    <>
      <h1 className="text-2xl font-semibold">Order {order.ref}</h1>
      <OrderUpdatesForm order={order.ref} words={WORDS} />
      {process.env.NODE_ENV !== 'production' && (
        <form action={leave} className="grid">
          <input type="hidden" name="order" value={order.ref} />
          <Button type="submit" variant="outline">Try it: the order leaves</Button>
        </form>
      )}
    </>
  )
}

/** Only to try it. In production your own code calls orderShipped when the parcel leaves. */
async function leave(form: FormData) {
  'use server'
  if (process.env.NODE_ENV !== 'production') await orderShipped(String(form.get('order')))
}
