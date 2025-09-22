const Explainer = () => {
  return (
    <div className="bg-background border border-border rounded p-6 mb-8">
      <h2 className="text-xl font-bold text-foreground mb-4">
        Compare SIP vs Smart Signal Performance
      </h2>
      <p className="text-foreground mb-4">
        Rezz analyzes systematic investment plans (SIP) against smart signal-based investing 
        to help you understand how automated strategies can enhance your mutual fund returns.
      </p>
      <div className="flex flex-wrap gap-4">
        <a href="#testing" className="text-brand hover:underline">
          How testing is done
        </a>
        <a href="#signals" className="text-brand hover:underline">
          How signals are created
        </a>
        <a href="#strategy" className="text-brand hover:underline">
          Why the strategy works
        </a>
        <a href="#faq" className="text-brand hover:underline">
          FAQ
        </a>
      </div>
    </div>
  );
};

export default Explainer;