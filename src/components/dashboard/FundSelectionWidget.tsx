import { useState, useEffect } from 'react';
import { Fund } from '@/types/fund';
import { getDataAdapter } from '@/data/adapter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X, Check, ChevronDown, Pencil } from 'lucide-react';

interface FundSelectionWidgetProps {
  selectedFunds: string[];
  onFundsChange: (funds: string[]) => void;
}

const FundSelectionWidget = ({ selectedFunds, onFundsChange }: FundSelectionWidgetProps) => {
  const [fundNames, setFundNames] = useState<{name: string}[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFunds, setFilteredFunds] = useState<{name: string}[]>([]);
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [currentPortfolio, setCurrentPortfolio] = useState<any>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const adapter = getDataAdapter();
        const fundList = await adapter.listFunds();
        const fundNames = fundList.map(f => ({ name: f.name }));
        
        setFundNames(fundNames);
        setFilteredFunds(fundNames);
        
        // Load user portfolios from Supabase
        try {
          const supabaseAdapter = adapter as any;
          if (supabaseAdapter.getUserPortfolios) {
            const userPortfolios = await supabaseAdapter.getUserPortfolios();
            setPortfolios(userPortfolios);
          }
        } catch (error) {
          console.error('Failed to load portfolios:', error);
        }
        
        // Load saved preset if exists
        const savedPreset = await adapter.loadPreset();
        if (savedPreset && savedPreset.length > 0) {
          onFundsChange(savedPreset);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [onFundsChange]);

  useEffect(() => {
    const filtered = fundNames.filter(fund =>
      fund.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredFunds(filtered);
  }, [searchQuery, fundNames]);

  useEffect(() => {
    if (currentPortfolio) {
      // Check if funds have changed from saved portfolio
      const originalFunds = currentPortfolio.funds || [];
      const selectedFundsSorted = [...selectedFunds].sort();
      const originalFundsSorted = [...originalFunds].sort();
      const hasActualChanges = JSON.stringify(originalFundsSorted) !== JSON.stringify(selectedFundsSorted);
      setHasChanges(hasActualChanges);
    } else {
      setHasChanges(selectedFunds.length > 0);
    }
  }, [selectedFunds, currentPortfolio]);

  const handleFundToggle = (fundName: string) => {
    if (selectedFunds.includes(fundName)) {
      onFundsChange(selectedFunds.filter(name => name !== fundName));
    } else if (selectedFunds.length < 20) {
      onFundsChange([...selectedFunds, fundName]);
    }
  };

  const handleRemoveFund = (fundName: string) => {
    onFundsChange(selectedFunds.filter(name => name !== fundName));
  };

  const handleCreatePortfolio = async () => {
    try {
      const portfolioName = `Portfolio ${portfolios.length + 1}`;
      const adapter = getDataAdapter() as any;
      
      // Create portfolio in Supabase
      const portfolio = await adapter.createPortfolio(portfolioName);
      
      // Add selected funds to portfolio
      for (const fundName of selectedFunds) {
        await adapter.addFundToPortfolio(portfolio.id, fundName);
      }
      
      // Save as preset
      await adapter.savePreset(selectedFunds);
      
      setCurrentPortfolio(portfolio);
      setPortfolios([...portfolios, portfolio]);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create portfolio:', error);
    }
  };

  const handleSavePortfolio = async () => {
    if (!currentPortfolio) return;
    
    try {
      const adapter = getDataAdapter() as any;
      
      // Get current portfolio funds
      const currentFunds = await adapter.getPortfolioFunds(currentPortfolio.id);
      const currentFundNames = currentFunds.map((f: any) => f.fund_name);
      
      // Remove funds that are no longer selected
      for (const fundName of currentFundNames) {
        if (!selectedFunds.includes(fundName)) {
          await adapter.removeFundFromPortfolio(currentPortfolio.id, fundName);
        }
      }
      
      // Add new funds
      for (const fundName of selectedFunds) {
        if (!currentFundNames.includes(fundName)) {
          await adapter.addFundToPortfolio(currentPortfolio.id, fundName);
        }
      }
      
      // Save as preset
      await adapter.savePreset(selectedFunds);
      
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save portfolio:', error);
    }
  };

  const handleSaveAsNew = async () => {
    try {
      const portfolioName = `Portfolio ${portfolios.length + 1}`;
      const adapter = getDataAdapter() as any;
      
      // Create new portfolio in Supabase
      const portfolio = await adapter.createPortfolio(portfolioName);
      
      // Add selected funds to new portfolio
      for (const fundName of selectedFunds) {
        await adapter.addFundToPortfolio(portfolio.id, fundName);
      }
      
      // Save as preset
      await adapter.savePreset(selectedFunds);
      
      setCurrentPortfolio(portfolio);
      setPortfolios([...portfolios, portfolio]);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create new portfolio:', error);
    }
  };

  const handlePortfolioClick = async (portfolio: any) => {
    try {
      const adapter = getDataAdapter() as any;
      const portfolioFunds = await adapter.getPortfolioFunds(portfolio.id);
      const fundNames = portfolioFunds.map((f: any) => f.fund_name);
      
      onFundsChange(fundNames);
      setCurrentPortfolio(portfolio);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to load portfolio:', error);
    }
  };

  const handleSaveName = async () => {
    if (!currentPortfolio || !editedName.trim()) return;
    
    try {
      const adapter = getDataAdapter() as any;
      await adapter.updatePortfolioName(currentPortfolio.id, editedName);
      
      const updatedPortfolio = { ...currentPortfolio, name: editedName };
      const updatedPortfolios = portfolios.map(p => 
        p.id === currentPortfolio.id ? updatedPortfolio : p
      );
      
      setCurrentPortfolio(updatedPortfolio);
      setPortfolios(updatedPortfolios);
      setIsEditingName(false);
    } catch (error) {
      console.error('Failed to update portfolio name:', error);
    }
  };

  if (loading) {
    return <div className="border border-border rounded p-4 mb-6">Loading funds...</div>;
  }

  return (
    <div className="border border-border rounded p-4 mb-6">
      {portfolios.length > 0 && (
        <div className="mb-4">
          <div className="text-sm text-foreground mb-2">Portfolios:</div>
          <div className="flex flex-wrap gap-2">
            {portfolios.map((portfolio) => (
              <Button
                key={portfolio.id}
                variant={currentPortfolio?.id === portfolio.id ? "default" : "outline"}
                size="sm"
                onClick={() => handlePortfolioClick(portfolio)}
                className="text-xs"
              >
                {portfolio.name}
              </Button>
            ))}
          </div>
        </div>
      )}

      {currentPortfolio && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="h-8 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                />
                <Button size="sm" onClick={handleSaveName}>Save</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-foreground">{currentPortfolio.name}</h3>
                <Pencil 
                  className="h-4 w-4 cursor-pointer text-foreground/70 hover:text-foreground"
                  onClick={() => {
                    setIsEditingName(true);
                    setEditedName(currentPortfolio.name);
                  }}
                />
              </div>
            )}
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
              <div className="flex items-center gap-2">
                {hasChanges && currentPortfolio && (
                  <div className="flex items-center">
                    <Button
                      onClick={handleSavePortfolio}
                      size="sm"
                      className="bg-brand text-brand-foreground hover:bg-brand/90"
                    >
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSaveAsNew}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                {!currentPortfolio && (
                  <Button
                    onClick={handleCreatePortfolio}
                    size="sm"
                    className="bg-brand text-brand-foreground hover:bg-brand/90"
                  >
                    Create Portfolio
                  </Button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedFunds.map((name, index) => (
                <Badge
                  key={name}
                  variant="secondary"
                  className="flex items-center gap-1 border-border"
                >
                  {name}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleRemoveFund(name)}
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
                  key={fund.name}
                  className="p-3 flex items-center justify-between hover:bg-hover cursor-pointer"
                  onClick={() => handleFundToggle(fund.name)}
                >
                  <div>
                    <div className="font-medium text-foreground">{fund.name}</div>
                  </div>
                  {selectedFunds.includes(fund.name) && (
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