import RedeemForm from "@/components/RedeemForm";

export const metadata = {
  title: "Redeem License",
  description: "Verify your purchase license code to download your Vellora White-Label Hotel Booking source code.",
};

export default function RedeemPage() {
  return (
    <section className="grid min-h-[85vh] place-items-center px-5 pt-28 pb-20 sm:px-6 sm:pt-32">
      <div className="w-full max-w-lg rounded-[2rem] border border-ink/10 bg-white p-7 shadow-sm sm:p-10">
        <p className="eyebrow">License Redemption</p>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">Redeem your license</h1>
        <p className="mt-2 text-sm text-mute">
          Enter your single-use purchase license code below to activate your <b>Single Hotel License</b> and download the clean white-label source code.
        </p>
        <RedeemForm />
      </div>
    </section>
  );
}
