import { useState, useEffect } from 'react';
import { Fund } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Check } from 'lucide-react';

interface FundSelectionWidgetProps {
  selectedFunds: string[];
  onFundsChange: (funds: string[]) => void;
}

const FundSelectionWidget = ({ selectedFunds, onFundsChange }: FundSelectionWidgetProps) => {
  const [funds, setFunds] = useState<Fund[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFunds, setFilteredFunds] = useState<Fund[]>([]);
  const [preset, setPreset] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const adapter = getDataAdapter();
        const [fundList, savedPreset] = await Promise.all([
          adapter.listFunds(),
          adapter.loadPreset(),
        ]);
        setFunds(fundList);
        setFilteredFunds(fundList);
        setPreset(savedPreset);
      } catch (error) {
        console.error('Failed to load funds:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const filtered = funds.filter(fund =>
      fund.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredFunds(filtered);
  }, [searchQuery, funds]);

  const handleFundToggle = (fundId: string) => {
    if (selectedFunds.includes(fundId)) {
      onFundsChange(selectedFunds.filter(id => id !== fundId));
    } else if (selectedFunds.length < 20) {
      onFundsChange([...selectedFunds, fundId]);
    }
  };

  const handleRemoveFund = (fundId: string) => {
    onFundsChange(selectedFunds.filter(id => id !== fundId));
  };

  const handleSubmitPreset = async () => {
    try {
      const adapter = getDataAdapter();
      await adapter.savePreset(selectedFunds);
      setPreset([...selectedFunds]);
    } catch (error) {
      console.error('Failed to save preset:', error);
    }
  };

  const handleApplyPreset = () => {
    if (preset) {
      onFundsChange(preset);
    }
  };

  const selectedFundNames = selectedFunds.map(id => 
    funds.find(f => f.id === id)?.name || id
  );

  if (loading) {
    return <div className="border border-border rounded p-4 mb-6">Loading funds...</div>;
  }

  return (
    <div className="border border-border rounded p-4 mb-6">
      {preset && (
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-foreground">Saved preset:</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleApplyPreset}
              className="text-xs border-border hover:bg-hover"
            >
              Top {preset.length} funds in India by AUM
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div>
          <Input
            placeholder="Search mutual funds..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border-border"
          />
        </div>

        {selectedFunds.length > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-foreground">
                Selected ({selectedFunds.length}/20):
              </span>
              <Button
                onClick={handleSubmitPreset}
                size="sm"
                className="bg-brand text-brand-foreground hover:bg-brand/90"
              >
                Save as Preset
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedFundNames.map((name, index) => (
                <Badge
                  key={selectedFunds[index]}
                  variant="secondary"
                  className="flex items-center gap-1 border-border"
                >
                  {name}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleRemoveFund(selectedFunds[index])}
                  />
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="max-h-64 overflow-y-auto border border-border rounded">
          {filteredFunds.length === 0 ? (
            <div className="p-4 text-center text-foreground">No funds found</div>
          ) : (
            <div className="divide-y divide-border">
              {filteredFunds.map((fund) => (
                <div
                  key={fund.id}
                  className="p-3 flex items-center justify-between hover:bg-hover cursor-pointer"
                  onClick={() => handleFundToggle(fund.id)}
                >
                  <div>
                    <div className="font-medium text-foreground">{fund.name}</div>
                    <div className="text-sm text-foreground/70">{fund.isin}</div>
                  </div>
                  {selectedFunds.includes(fund.id) && (
                    <Check className="h-4 w-4 text-brand" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FundSelectionWidget;