import { useState } from 'react';
import { AutomationLead } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface CtaStepperProps {
  availableFunds: string[];
}

const CtaStepper = ({ availableFunds }: CtaStepperProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<AutomationLead>>({
    amountRange: [10000, 50000],
    funds: [],
    method: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleOpen = () => {
    setIsOpen(true);
    setStep(1);
    setIsSubmitted(false);
  };

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handlePrevious = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    if (!formData.amountRange || !formData.funds || !formData.method) return;

    try {
      setIsSubmitting(true);
      const adapter = getDataAdapter();
      await adapter.submitAutomationLead(formData as AutomationLead);
      setIsSubmitted(true);
      setStep(4);
    } catch (error) {
      console.error('Failed to submit lead:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAmountChange = (value: number[]) => {
    setFormData({ ...formData, amountRange: [value[0], value[1]] as [number, number] });
  };

  const handleFundToggle = (fundId: string) => {
    const currentFunds = formData.funds || [];
    if (currentFunds.includes(fundId)) {
      setFormData({ ...formData, funds: currentFunds.filter(id => id !== fundId) });
    } else {
      setFormData({ ...formData, funds: [...currentFunds, fundId] });
    }
  };

  if (!isOpen) {
    return (
      <div className="border border-border rounded p-6 text-center mb-8">
        <Button
          onClick={handleOpen}
          className="bg-brand text-brand-foreground hover:bg-brand/90"
        >
          Learn how automation using these signals works
        </Button>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="border border-border rounded p-6 text-center mb-8">
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-brand">Thank you!</h3>
          <p className="text-foreground">We'll get back to you shortly.</p>
          <Button
            onClick={() => setIsOpen(false)}
            variant="outline"
            className="border-border hover:bg-hover"
          >
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-border rounded p-6 mb-8">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-medium text-foreground">
            Setup Automation - Step {step} of 3
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsOpen(false)}
            className="border-border hover:bg-hover"
          >
            ×
          </Button>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <Label className="text-foreground">Amount to automate (₹)</Label>
            <div className="px-4">
              <Slider
                value={formData.amountRange || [10000, 50000]}
                onValueChange={handleAmountChange}
                max={500000}
                min={1000}
                step={1000}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-foreground/70 mt-2">
                <span>₹{((formData.amountRange?.[0] || 10000) / 1000).toFixed(0)}K</span>
                <span>₹{((formData.amountRange?.[1] || 50000) / 1000).toFixed(0)}K</span>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <Label className="text-foreground">Select funds to automate</Label>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {availableFunds.slice(0, 10).map((fundId) => (
                <div
                  key={fundId}
                  className="flex items-center space-x-2 p-2 border border-border rounded cursor-pointer hover:bg-hover"
                  onClick={() => handleFundToggle(fundId)}
                >
                  <input
                    type="checkbox"
                    checked={formData.funds?.includes(fundId) || false}
                    onChange={() => handleFundToggle(fundId)}
                    className="rounded border-border"
                  />
                  <span className="text-foreground text-sm">{fundId.replace('-', ' ').toUpperCase()}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-foreground/70">
              Selected: {formData.funds?.length || 0} funds
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <Label className="text-foreground">Choose automation method</Label>
            <RadioGroup
              value={formData.method}
              onValueChange={(method) => setFormData({ ...formData, method })}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="signals" id="signals" />
                <Label htmlFor="signals" className="text-foreground">Smart Signals</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="sip" id="sip" />
                <Label htmlFor="sip" className="text-foreground">Traditional SIP</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="hybrid" id="hybrid" />
                <Label htmlFor="hybrid" className="text-foreground">Hybrid Approach</Label>
              </div>
            </RadioGroup>
          </div>
        )}

        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={step === 1}
            className="border-border hover:bg-hover"
          >
            Previous
          </Button>
          
          {step < 3 ? (
            <Button
              onClick={handleNext}
              disabled={
                (step === 1 && !formData.amountRange) ||
                (step === 2 && (!formData.funds || formData.funds.length === 0))
              }
              className="bg-brand text-brand-foreground hover:bg-brand/90"
            >
              Next
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!formData.method || isSubmitting}
              className="bg-brand text-brand-foreground hover:bg-brand/90"
            >
              {isSubmitting ? 'Submitting...' : 'Submit'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CtaStepper;