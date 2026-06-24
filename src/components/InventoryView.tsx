import React, { useState } from 'react';
import { 
  Package, 
  Plus, 
  TrendingUp, 
  AlertTriangle, 
  PlusCircle, 
  CheckCircle, 
  Trash2, 
  X,
  Search,
  Coffee,
  Database
} from 'lucide-react';
import { InventoryItem } from '../types';

interface InventoryViewProps {
  inventory: InventoryItem[];
  settings: SystemSettings;
  currentUserRole: string;
  onUpdateInventory: (updated: InventoryItem[]) => void;
  onAddActivityLog: (action: string, category: 'System' | 'Billing' | 'Stations' | 'Inventory' | 'Employees', type: 'info' | 'warning' | 'security') => void;
  onTriggerNotification: (title: string, msg: string, type: 'info' | 'warning' | 'error' | 'success') => void;
}

import { SystemSettings } from '../types';

export default function InventoryView({
  inventory,
  settings,
  currentUserRole,
  onUpdateInventory,
  onAddActivityLog,
  onTriggerNotification
}: InventoryViewProps) {
  // --- STATE ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  // Form Fields: Add Item
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<'Drink' | 'Snack' | 'Accessory' | 'Service'>('Drink');
  const [newItemStock, setNewItemStock] = useState(20);
  const [newItemMinStock, setNewItemMinStock] = useState(10);
  const [newItemPrice, setNewItemPrice] = useState(2.50);
  const [newItemCost, setNewItemCost] = useState(1.00);

  // Form Fields: Restock
  const [restockAmount, setRestockAmount] = useState(10);

  // --- ACTIONS ---

  const handleAddItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    const exists = inventory.some(i => i.name.toLowerCase() === newItemName.trim().toLowerCase());
    if (exists) {
      onTriggerNotification("Duplicate Item", "An inventory item with this exact name already exists.", "warning");
      return;
    }

    const newItem: InventoryItem = {
      id: `inv_${Date.now()}`,
      name: newItemName,
      category: newItemCategory,
      stock: Number(newItemStock),
      minStock: Number(newItemMinStock),
      price: Number(newItemPrice),
      cost: Number(newItemCost)
    };

    onUpdateInventory([...inventory, newItem]);
    onAddActivityLog(`Provisioned new inventory item: ${newItemName}`, 'Inventory', 'info');
    onTriggerNotification("Item Provisioned", `${newItemName} added to the canteen inventory.`, "success");

    // Reset
    setNewItemName('');
    setNewItemCategory('Drink');
    setNewItemStock(20);
    setNewItemMinStock(10);
    setNewItemPrice(2.50);
    setNewItemCost(1.00);
    setIsAddItemOpen(false);
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const updated = inventory.map(item => {
      if (item.id === selectedItem.id) {
        const nextStock = item.stock + Number(restockAmount);
        onAddActivityLog(`Replenished stock of ${item.name} (+${restockAmount} units)`, 'Inventory', 'info');
        onTriggerNotification("Stock Restocked", `Added ${restockAmount} units of ${item.name}.`, "success");
        return {
          ...item,
          stock: nextStock
        };
      }
      return item;
    });

    onUpdateInventory(updated);
    setRestockAmount(10);
    setIsRestockOpen(false);
    setSelectedItem(null);
  };

  const handleDeleteItem = (itemId: string, itemName: string) => {
    if (currentUserRole !== 'Administrator') {
      onTriggerNotification("Restricted Action", "Only Administrators are authorized to purge canteen items.", "error");
      return;
    }

    if (window.confirm(`Are you sure you want to permanently remove ${itemName} from inventory?`)) {
      const filtered = inventory.filter(i => i.id !== itemId);
      onUpdateInventory(filtered);
      onAddActivityLog(`Purged canteen item: ${itemName}`, 'Inventory', 'warning');
      onTriggerNotification("Item Purged", `${itemName} removed from inventory logs.`, "warning");
    }
  };

  // --- FILTER MATH ---
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'All' || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-100 flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-500" />
            Snack Bar & Refreshment Inventory
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Manage stock levels for drinks, food, tournament cards, accessories, and track profit margins on canteen sales.
          </p>
        </div>
        <div>
          <button
            onClick={() => setIsAddItemOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg shadow-emerald-950/30 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Provision New Item
          </button>
        </div>
      </div>

      {/* Quick summary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">Total Items</span>
            <span className="text-xl font-mono font-bold text-slate-200 mt-1 block">{inventory.length} SKUs</span>
          </div>
          <Database className="h-8 w-8 text-slate-700" />
        </div>

        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">Low Stock Warnings</span>
            <span className="text-xl font-mono font-bold text-rose-400 mt-1 block">
              {inventory.filter(i => i.stock <= i.minStock).length} alerts active
            </span>
          </div>
          <AlertTriangle className="h-8 w-8 text-rose-500/20" />
        </div>

        <div className="bg-[#161618] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-500 block font-bold uppercase tracking-wider">Average gross margin</span>
            <span className="text-xl font-mono font-bold text-emerald-400 mt-1 block">
              {(() => {
                const totalMargin = inventory.reduce((sum, item) => sum + ((item.price - item.cost) / item.price), 0);
                return `${((totalMargin / inventory.length) * 100).toFixed(0)}%`;
              })()}
            </span>
          </div>
          <TrendingUp className="h-8 w-8 text-emerald-500/20" />
        </div>
      </div>

      {/* Search and Category filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </span>
          <input
            type="text"
            placeholder="Search items by SKU brand name..."
            className="w-full bg-[#09090B] border border-white/5 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 placeholder-slate-500 font-medium"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex bg-[#09090B] border border-white/5 rounded-lg p-0.5 text-xs font-semibold shrink-0">
          {(['All', 'Drink', 'Snack', 'Accessory', 'Service'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-1.5 rounded-md transition ${filterCategory === cat ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of items */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredInventory.map(item => {
          const isLowStock = item.stock <= item.minStock;
          const profit = item.price - item.cost;
          const margin = (profit / item.price) * 100;

          let stockBorder = "border-white/5 bg-[#161618]";
          let stockText = "In Stock";
          let stockColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";

          if (item.stock === 0) {
            stockBorder = "border-rose-500/20 bg-[#161618]/40 opacity-75";
            stockText = "OUT OF STOCK";
            stockColor = "text-rose-400 bg-rose-500/10 border-rose-500/20 font-bold animate-pulse";
          } else if (isLowStock) {
            stockBorder = "border-amber-500/20 bg-[#161618]";
            stockText = "LOW STOCK WARNING";
            stockColor = "text-amber-400 bg-amber-500/10 border-amber-500/20 font-bold";
          }

          return (
            <div key={item.id} className={`border rounded-xl p-4 flex flex-col justify-between h-[210px] transition duration-150 ${stockBorder}`}>
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded border border-white/5 bg-[#09090B] font-mono text-slate-500 font-bold">
                    {item.category}
                  </span>
                  <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded border ${stockColor}`}>
                    {stockText}
                  </span>
                </div>

                <h3 className="font-display font-bold text-slate-100 text-sm mt-3 truncate">{item.name}</h3>
                
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs border-t border-b border-white/5 py-2 font-mono">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-sans">Cost Price</span>
                    <span className="text-slate-300 font-bold">{settings.currencySymbol}{item.cost.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block uppercase font-sans">Retail Price</span>
                    <span className="text-slate-100 font-bold">{settings.currencySymbol}{item.price.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between gap-2.5 mt-3">
                <span className="text-[10px] text-slate-500 font-medium">
                  Margin: <span className="text-emerald-400 font-mono font-bold">{margin.toFixed(0)}%</span>
                </span>
                
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setSelectedItem(item);
                      setIsRestockOpen(true);
                    }}
                    className="px-2.5 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 text-xs font-semibold rounded-lg flex items-center gap-1 transition cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Restock ({item.stock})
                  </button>
                  {currentUserRole === 'Administrator' && (
                    <button
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 border border-white/5 hover:border-rose-500/30 rounded-lg transition"
                      title="Purge SKU"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* --- MODAL: PROVISION CANTEEN SKU --- */}
      {isAddItemOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-slate-100 text-sm">Provision Canteen Stock Item</h3>
              <button onClick={() => setIsAddItemOpen(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddItemSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Item SKU Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Red Bull Energy 250ml"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  value={newItemName}
                  onChange={e => setNewItemName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Category type</label>
                  <select
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    value={newItemCategory}
                    onChange={e => setNewItemCategory(e.target.value as any)}
                  >
                    <option value="Drink">Drinks Bar</option>
                    <option value="Snack">Food Snacks</option>
                    <option value="Accessory">Console Accessory</option>
                    <option value="Service">Other Services</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Initial stock level</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                    value={newItemStock}
                    onChange={e => setNewItemStock(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Cost Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                    value={newItemCost}
                    onChange={e => setNewItemCost(Number(e.target.value))}
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Retail Selling Price ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                    value={newItemPrice}
                    onChange={e => setNewItemPrice(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Low-Stock Alert Threshold</label>
                <input
                  type="number"
                  min="1"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                  value={newItemMinStock}
                  onChange={e => setNewItemMinStock(Number(e.target.value))}
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddItemOpen(false)}
                  className="px-4 py-2 border border-white/5 hover:bg-[#09090B] text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: REPLENISH STOCK --- */}
      {isRestockOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161618] border border-white/5 w-full max-w-sm rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-100 text-sm">Replenish SKU Stock</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">{selectedItem.name}</p>
              </div>
              <button onClick={() => {
                setIsRestockOpen(false);
                setSelectedItem(null);
              }} className="text-slate-400 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-xs text-slate-400 font-semibold block mb-1">Number of items to add</label>
                <input
                  type="number"
                  required
                  min="1"
                  className="w-full bg-[#09090B] border border-white/5 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                  value={restockAmount}
                  onChange={e => setRestockAmount(Math.max(1, Number(e.target.value)))}
                />
                <span className="text-[10px] text-slate-500 block mt-1">
                  Current quantity on shelf: <span className="font-bold text-slate-300 font-mono">{selectedItem.stock}</span> units.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsRestockOpen(false);
                    setSelectedItem(null);
                  }}
                  className="px-4 py-2 border border-white/5 hover:bg-[#09090B] text-slate-400 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold"
                >
                  Apply Stock Inflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
