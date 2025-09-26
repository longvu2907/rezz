import { useState, useEffect } from 'react';
import { Fund } from '@/types/fund';
import {
  listFundNames,
  getUserPortfolios,
  createPortfolioWithSchemes,
  replacePortfolioFundsByScheme,
  renamePortfolio,
} from '@/data/adapter';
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
  const [portfolioFundsById, setPortfolioFundsById] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const fundList = await listFundNames();
        const fundNames = fundList.map(f => ({ name: f.name }));
        
        setFundNames(fundNames);
        setFilteredFunds(fundNames);
        
        // Load user portfolios from Supabase and build local mapping of portfolio -> funds
        try {
          const userPortfolios = await getUserPortfolios();
          setPortfolios(userPortfolios);

          const map: Record<string, string[]> = {};
          for (const p of userPortfolios || []) {
            const nested = (p && (p.funds || p.items || p.portfolio_funds)) || [];
            const names = (nested as any[])
              .map((it: any) => it?.scheme || it?.fund_name || it?.name)
              .filter(Boolean);
            if (p?.id) map[p.id] = names as string[];
          }
          setPortfolioFundsById(map);
        } catch (error) {
          console.error('Failed to load portfolios:', error);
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
      await createPortfolioWithSchemes(portfolioName, selectedFunds);

      // Refresh portfolios and mapping
      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);
      const map: Record<string, string[]> = {};
      for (const p of userPortfolios || []) {
        const nested = (p && (p.funds || p.items || p.portfolio_funds)) || [];
        const names = (nested as any[])
          .map((it: any) => it?.scheme || it?.fund_name || it?.name)
          .filter(Boolean);
        if (p?.id) map[p.id] = names as string[];
      }
      setPortfolioFundsById(map);

      // Set current portfolio to the last/most recent item
      if (userPortfolios && userPortfolios.length > 0) {
        setCurrentPortfolio(userPortfolios[0]);
      }
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create portfolio:', error);
    }
  };

  const handleSavePortfolio = async () => {
    if (!currentPortfolio) return;
    
    try {
      await replacePortfolioFundsByScheme(currentPortfolio.id, selectedFunds);

      // Refresh portfolios and mapping
      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);
      const map: Record<string, string[]> = {};
      for (const p of userPortfolios || []) {
        const nested = (p && (p.funds || p.items || p.portfolio_funds)) || [];
        const names = (nested as any[])
          .map((it: any) => it?.scheme || it?.fund_name || it?.name)
          .filter(Boolean);
        if (p?.id) map[p.id] = names as string[];
      }
      setPortfolioFundsById(map);
      
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save portfolio:', error);
    }
  };

  const handleSaveAsNew = async () => {
    try {
      const portfolioName = `Portfolio ${portfolios.length + 1}`;
      await createPortfolioWithSchemes(portfolioName, selectedFunds);

      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);
      const map: Record<string, string[]> = {};
      for (const p of userPortfolios || []) {
        const nested = (p && (p.funds || p.items || p.portfolio_funds)) || [];
        const names = (nested as any[])
          .map((it: any) => it?.scheme || it?.fund_name || it?.name)
          .filter(Boolean);
        if (p?.id) map[p.id] = names as string[];
      }
      setPortfolioFundsById(map);

      if (userPortfolios && userPortfolios.length > 0) {
        setCurrentPortfolio(userPortfolios[0]);
      }
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create new portfolio:', error);
    }
  };

  const handlePortfolioClick = async (portfolio: any) => {
    try {
      const fundNames = portfolioFundsById[portfolio.id] || [];
      onFundsChange(fundNames);
      setCurrentPortfolio(portfolio);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to load portfolio from local mapping:', error);
    }
  };

  const handleSaveName = async () => {
    if (!currentPortfolio || !editedName.trim()) return;
    
    try {
      await renamePortfolio(currentPortfolio.id, editedName);
      
      // Refresh portfolios to reflect rename
      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);
      const updated = userPortfolios.find((p: any) => p.id === currentPortfolio.id) || currentPortfolio;
      setCurrentPortfolio(updated);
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