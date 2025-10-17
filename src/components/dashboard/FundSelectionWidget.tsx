'use client';

import {
  createPortfolioWithSchemes,
  getUserPortfolios,
  renamePortfolio,
  updatePortfolioFunds,
} from '@/actions/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserPortfolio } from '@/db/schema';
import { formatDate, formatFundName } from '@/lib/utils';
import { useFundStore } from '@/store/fund.store';
import { Check, Loader2, Pencil, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface FundSelectionWidgetProps {
  fundNames: { name: string; displayName: string }[];
}

const FundSelectionWidget = ({ fundNames }: FundSelectionWidgetProps) => {
  const { selectedFunds, setSelectedFunds } = useFundStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPortfolio, setCurrentPortfolio] =
    useState<UserPortfolio | null>(null);
  const [portfolios, setPortfolios] = useState<UserPortfolio[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [isLoadingPortfolios, setIsLoadingPortfolios] = useState(false);
  const [isCreatingPortfolio, setIsCreatingPortfolio] = useState(false);
  const [loadingPortfolioId, setLoadingPortfolioId] = useState<string | null>(
    null,
  );
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isSavingName, setIsSavingName] = useState(false);
  const [isSavingPortfolio, setIsSavingPortfolio] = useState(false);
  const [isSavingAsNew, setIsSavingAsNew] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Fetch portfolios on component mount
  useEffect(() => {
    const fetchPortfolios = async () => {
      try {
        setIsLoadingPortfolios(true);
        const userPortfolios = await getUserPortfolios();
        setPortfolios(userPortfolios);
      } catch (error) {
        console.error('Failed to fetch portfolios:', error);
      } finally {
        setIsLoadingPortfolios(false);
      }
    };

    fetchPortfolios();
  }, []);

  const filteredFundNames = useMemo(() => {
    if (!searchQuery.trim()) return fundNames ?? [];

    const query = searchQuery.toLowerCase().trim();
    const terms = query.split(/\s+/); // Split into individual words

    return (
      fundNames?.filter(value => {
        const displayName = value.displayName.toLowerCase();

        // Check if all search terms exist in the display name
        return terms.every(term => displayName.includes(term));
      }) ?? []
    );
  }, [searchQuery, fundNames]);

  const handleFundToggle = (fundName: {
    name: string;
    displayName: string;
  }) => {
    let newSelectedFunds;
    if (selectedFunds.some(selected => selected.name === fundName.name)) {
      newSelectedFunds = selectedFunds.filter(
        ({ name }) => name !== fundName.name,
      );
    } else if (selectedFunds.length < 20) {
      newSelectedFunds = [...selectedFunds, fundName];
    } else {
      return; // Don't make changes if at limit
    }

    setSelectedFunds(newSelectedFunds);

    // Check if changes were made compared to current portfolio
    if (currentPortfolio) {
      const currentFundNames =
        currentPortfolio.funds?.map(f => f.fundName).sort() || [];
      const newFundNames = newSelectedFunds.map(f => f.name).sort();
      const hasChangedFromPortfolio =
        currentFundNames.length !== newFundNames.length ||
        !currentFundNames.every((name, index) => name === newFundNames[index]);
      setHasChanges(hasChangedFromPortfolio);
    }
  };
  const handleRemoveFund = (fundName: string) => {
    const newSelectedFunds = selectedFunds.filter(
      ({ name }) => name !== fundName,
    );
    setSelectedFunds(newSelectedFunds);

    // Check if changes were made compared to current portfolio
    if (currentPortfolio) {
      const currentFundNames =
        currentPortfolio.funds?.map(f => f.fundName).sort() || [];
      const newFundNames = newSelectedFunds.map(f => f.name).sort();
      const hasChangedFromPortfolio =
        currentFundNames.length !== newFundNames.length ||
        !currentFundNames.every((name, index) => name === newFundNames[index]);
      setHasChanges(hasChangedFromPortfolio);
    }
  };

  const handleCreatePortfolio = async () => {
    try {
      setIsCreatingPortfolio(true);
      const portfolioName = `New Portfolio ${formatDate(new Date())}`;
      await createPortfolioWithSchemes(
        portfolioName,
        selectedFunds.map(f => f.name),
      );

      // Refresh portfolios and mapping
      setIsLoadingPortfolios(true);
      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);

      // Set current portfolio to the last/most recent item
      if (userPortfolios && userPortfolios.length > 0) {
        setCurrentPortfolio(userPortfolios[0]);
      }
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create portfolio:', error);
    } finally {
      setIsCreatingPortfolio(false);
      setIsLoadingPortfolios(false);
    }
  };

  const handlePortfolioClick = async (portfolio: UserPortfolio) => {
    try {
      setLoadingPortfolioId(portfolio.id);

      // If clicking the same portfolio, toggle it off (deselect)
      if (currentPortfolio?.id === portfolio.id) {
        setSelectedFunds([]);
        setCurrentPortfolio(null);
        setHasChanges(false);
        return;
      }

      // Load the new portfolio
      const fundNames =
        portfolio.funds?.map(f => ({
          name: f.fundName,
          displayName: formatFundName(f.fundName),
        })) || [];
      setSelectedFunds(fundNames);
      setCurrentPortfolio(portfolio);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to load portfolio:', error);
    } finally {
      setLoadingPortfolioId(null);
    }
  };

  const handleSaveName = async () => {
    if (!currentPortfolio || !editedName.trim()) return;

    const uniqueName = getUniquePortfolioName(editedName);

    try {
      setIsSavingName(true);
      await renamePortfolio(currentPortfolio.id, uniqueName);

      // Update local state
      setCurrentPortfolio({ ...currentPortfolio, name: uniqueName });

      // Update the portfolio in the portfolios list
      setPortfolios(prev =>
        prev.map(p =>
          p.id === currentPortfolio.id ? { ...p, name: uniqueName } : p,
        ),
      );

      setIsEditingName(false);
    } catch (error) {
      console.error('Failed to update portfolio name:', error);
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSavePortfolio = async () => {
    if (!currentPortfolio) return;

    try {
      setIsSavingPortfolio(true);
      await updatePortfolioFunds(
        currentPortfolio.id,
        selectedFunds.map(f => f.name),
      );

      // Update the current portfolio's funds in the local state
      const updatedPortfolio = {
        ...currentPortfolio,
        funds: selectedFunds.map(f => ({
          portfolioId: currentPortfolio.id,
          fundName: f.name,
          weight: 1 / selectedFunds.length,
        })),
      };
      setCurrentPortfolio(updatedPortfolio);

      // Update the portfolio in the portfolios list
      setPortfolios(prev =>
        prev.map(p => (p.id === currentPortfolio.id ? updatedPortfolio : p)),
      );

      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save portfolio:', error);
    } finally {
      setIsSavingPortfolio(false);
    }
  };

  const handleSaveAsNew = async () => {
    try {
      setIsSavingAsNew(true);
      const portfolioName = `New Portfolio ${formatDate(new Date())}`;
      const newPortfolio = await createPortfolioWithSchemes(
        portfolioName,
        selectedFunds.map(f => f.name),
      );

      // Refresh portfolios
      const userPortfolios = await getUserPortfolios();
      setPortfolios(userPortfolios);

      // Set the new portfolio as current
      if (newPortfolio) {
        const portfolioWithFunds = {
          ...newPortfolio,
          funds: selectedFunds.map(f => ({
            portfolioId: newPortfolio.id,
            fundName: f.name,
            weight: 1 / selectedFunds.length,
          })),
        };
        setCurrentPortfolio(portfolioWithFunds);
      }

      setHasChanges(false);
    } catch (error) {
      console.error('Failed to create new portfolio:', error);
    } finally {
      setIsSavingAsNew(false);
    }
  };

  const getUniquePortfolioName = (baseName: string): string => {
    const existingNames = portfolios.map(p => p.name.toLowerCase());
    let uniqueName = baseName;
    let counter = 1;

    while (existingNames.includes(uniqueName.toLowerCase())) {
      uniqueName = `${baseName} (${counter})`;
      counter++;
    }

    return uniqueName;
  };

  return (
    <div className="border border-border rounded p-4 mb-6">
      {(portfolios.length > 0 || isLoadingPortfolios) && (
        <div className="mb-4">
          <div className="text-sm text-foreground mb-2">Portfolios:</div>
          <div className="flex flex-nowrap overflow-auto gap-2">
            {isLoadingPortfolios ? (
              <div className="flex items-center gap-2 text-sm text-foreground/70">
                <Loader2 className="h-3 w-3 animate-spin" />
                Loading portfolios...
              </div>
            ) : (
              portfolios.map((portfolio: any) => (
                <Button
                  key={portfolio.id}
                  variant={
                    currentPortfolio?.id === portfolio.id
                      ? 'default'
                      : 'outline'
                  }
                  size="sm"
                  onClick={() => handlePortfolioClick(portfolio)}
                  className="text-xs"
                  disabled={loadingPortfolioId === portfolio.id}
                >
                  {loadingPortfolioId === portfolio.id ? (
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                  ) : null}
                  {portfolio.name}
                </Button>
              ))
            )}
          </div>
        </div>
      )}

      {/* <AutomationCTA /> */}

      {currentPortfolio && (
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editedName}
                  onChange={e => setEditedName(e.target.value)}
                  className="h-8 text-sm"
                  onKeyDown={e => e.key === 'Enter' && handleSaveName()}
                />
                <Button
                  size="sm"
                  onClick={handleSaveName}
                  disabled={!editedName.trim() || isSavingName}
                >
                  {isSavingName && (
                    <Loader2 className="h-3 w-3 animate-spin mr-1" />
                  )}
                  {isSavingName ? 'Saving...' : 'Save'}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-foreground">
                  {currentPortfolio.name}
                </h3>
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
            onChange={e => setSearchQuery(e.target.value)}
            className="border-border"
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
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
                  <div className="flex items-center gap-1">
                    <Button
                      onClick={handleSavePortfolio}
                      size="sm"
                      className="bg-brand text-brand-foreground hover:bg-brand/90"
                      disabled={isSavingPortfolio || isSavingAsNew}
                    >
                      {isSavingPortfolio && (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      )}
                      {isSavingPortfolio ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSaveAsNew}
                      disabled={isSavingAsNew || selectedFunds.length === 0}
                      title="Save as new portfolio"
                    >
                      {isSavingAsNew ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          Saving...
                        </>
                      ) : (
                        'Save as New'
                      )}
                    </Button>
                  </div>
                )}

                {!currentPortfolio && (
                  <Button
                    onClick={handleCreatePortfolio}
                    size="sm"
                    className="bg-brand text-brand-foreground hover:bg-brand/90"
                    disabled={isCreatingPortfolio}
                  >
                    {isCreatingPortfolio && (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    )}
                    {isCreatingPortfolio ? 'Creating...' : 'Create Portfolio'}
                  </Button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedFunds.map(({ name, displayName }) => (
                <Badge
                  key={name}
                  variant="secondary"
                  className="flex items-center gap-1 border-border"
                >
                  {displayName}
                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() => handleRemoveFund(name)}
                  />
                </Badge>
              ))}
            </div>
          </div>
        )}

        {isFocused && (
          <div className="max-h-64 overflow-y-auto border border-border rounded">
            {filteredFundNames.length === 0 ? (
              <div className="p-4 text-center text-foreground">
                No funds found
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredFundNames.map(fund => (
                  <div
                    key={fund.name}
                    className="p-3 flex items-center justify-between hover:bg-hover cursor-pointer"
                    onMouseDown={e => {
                      e.preventDefault(); // Prevent blur from firing
                      handleFundToggle(fund);
                    }}
                  >
                    <div>
                      <div className="font-medium text-foreground text-sm">
                        {fund.displayName}
                      </div>
                    </div>
                    {selectedFunds.some(
                      selectedFund => selectedFund.name === fund.name,
                    ) && <Check className="h-4 w-4 text-brand" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FundSelectionWidget;
