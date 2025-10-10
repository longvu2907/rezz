'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const faqData = [
  {
    question: 'What are Smart Signals?',
    answer:
      'Smart Signals are data-driven indicators that help identify optimal investment timing based on market conditions, fund performance metrics, and risk factors.',
  },
  {
    question: 'How is SIP different from Smart Signal investing?',
    answer:
      'SIP (Systematic Investment Plan) invests a fixed amount regularly regardless of market conditions, while Smart Signal investing adjusts investment timing and amounts based on market signals.',
  },
  {
    question: 'What is XIRR?',
    answer:
      'XIRR (Extended Internal Rate of Return) is a method to calculate returns for investments with irregular cash flows, providing a more accurate picture of investment performance.',
  },
  {
    question: 'How reliable are the performance comparisons?',
    answer:
      "Our comparisons use historical data and backtesting methodologies. Past performance doesn't guarantee future results, and actual returns may vary.",
  },
  {
    question: 'Can I use both SIP and Smart Signals together?',
    answer:
      'Yes, a hybrid approach combining regular SIP with Smart Signal-based additional investments can help balance systematic investing with market timing.',
  },
  {
    question: 'What are the risks involved?',
    answer:
      'All mutual fund investments carry market risks. Smart Signal strategies may help optimize timing but cannot eliminate market volatility or guarantee profits.',
  },
];

const Faq = () => {
  const [openItems, setOpenItems] = useState<number[]>([]);

  const toggleItem = (index: number) => {
    if (openItems.includes(index)) {
      setOpenItems(openItems.filter(i => i !== index));
    } else {
      setOpenItems([...openItems, index]);
    }
  };

  return (
    <div id="faq" className="space-y-4">
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Frequently Asked Questions
      </h2>
      {faqData.map((item, index) => (
        <div key={index} className="border border-border rounded">
          <button
            className="w-full px-4 py-3 text-left flex justify-between items-center hover:bg-hover"
            onClick={() => toggleItem(index)}
          >
            <span className="font-medium text-foreground">{item.question}</span>
            {openItems.includes(index) ? (
              <ChevronUp className="h-4 w-4 text-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-foreground" />
            )}
          </button>
          {openItems.includes(index) && (
            <div className="px-4 pb-3 text-foreground border-t border-border">
              <p className="pt-3">{item.answer}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Faq;
