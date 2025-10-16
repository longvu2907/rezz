'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useFundStore } from '@/store/fund.store';

const AutomationCTA: React.FC = () => {
  const [openStep, setOpenStep] = useState<
    'none' | 'amount' | 'confirm' | 'pending' | 'notify'
  >('none');
  const [monthlyAmount, setMonthlyAmount] = useState('');
  const [notify, setNotify] = useState(false);
  const [email, setEmail] = useState('');
  const { selectedFunds } = useFundStore();

  return (
    <div className="mb-6">
      <Button
        size="lg"
        className="w-full"
        onClick={() => setOpenStep('amount')}
        disabled={selectedFunds.length === 0}
      >
        Enroll
      </Button>

      {/* Dialog Step 1: Select Amount */}
      <Dialog
        open={openStep === 'amount'}
        onOpenChange={v => !v && setOpenStep('none')}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set Monthly Target Amount</DialogTitle>
          </DialogHeader>
          <div className="mb-2 text-sm text-muted-foreground">
            Monthly contribution will range 0.5x–1x of amount depending on
            opportunity.
          </div>
          <Input
            type="number"
            placeholder="Enter monthly amount"
            value={monthlyAmount}
            onChange={e => setMonthlyAmount(e.target.value)}
            min={0}
            className="mb-4"
          />
          <div className="mb-4">
            <div className="font-semibold mb-1">Funds in your portfolio:</div>
            <ul className="list-disc ml-6">
              {selectedFunds.map(f => (
                <li key={f.name}>{f.displayName}</li>
              ))}
            </ul>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setOpenStep('confirm');
              }}
              disabled={monthlyAmount === ''}
            >
              Proceed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Step 2: Confirm */}
      <Dialog
        open={openStep === 'confirm'}
        onOpenChange={v => !v && setOpenStep('none')}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Automation Enrollment</DialogTitle>
          </DialogHeader>
          <div className="mb-2 text-sm text-muted-foreground">
            Monthly contribution will range 0.5x–1x of amount depending on
            opportunity.
          </div>
          <div className="mb-4">
            <div className="font-semibold mb-1">Funds chosen:</div>
            <ul className="list-disc ml-6">
              {selectedFunds.map(f => (
                <li key={f.name}>{f.displayName}</li>
              ))}
            </ul>
            <div className="mt-2">
              Amount: <span className="font-bold">₹{monthlyAmount}</span>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpenStep('amount')} variant={'outline'}>
              Back
            </Button>
            <Button onClick={() => setOpenStep('pending')}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Step 3: Pending + Notification */}
      <Dialog
        open={openStep === 'pending'}
        onOpenChange={v => !v && setOpenStep('none')}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Distributor Integration Pending</DialogTitle>
          </DialogHeader>
          <div className="mb-4 text-sm text-muted-foreground">
            Interested in getting notified for smart signals daily?
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Checkbox
              checked={notify}
              onCheckedChange={v => setNotify(!!v)}
              id="notify"
            />
            <label htmlFor="notify" className="text-sm">
              Yes, notify me
            </label>
          </div>
          {notify && (
            <Input
              type="email"
              placeholder="Your email address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="mb-2"
            />
          )}
          <DialogFooter>
            <Button onClick={() => setOpenStep('none')}>Submit</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AutomationCTA;
