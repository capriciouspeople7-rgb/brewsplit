import React from "react";
import { useApp } from "../context/AppContext";
import { X, AlertTriangle, CheckCircle, Info, Beer, DollarSign } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const ToastCenter: React.FC = () => {
  const { notifications, dismissNotification } = useApp();

  const getIcon = (type: string) => {
    switch (type) {
      case "low_inventory":
        return <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />;
      case "outstanding_payment":
        return <DollarSign className="h-5 w-5 text-orange-500 shrink-0" />;
      case "new_purchase":
        return <Beer className="h-5 w-5 text-emerald-500 shrink-0" />;
      case "new_consumption":
        return <CheckCircle className="h-5 w-5 text-blue-500 shrink-0" />;
      default:
        return <Info className="h-5 w-5 text-slate-400 shrink-0" />;
    }
  };

  const getBgColor = (type: string) => {
    switch (type) {
      case "low_inventory":
        return "border-amber-500/30 bg-slate-900/90 shadow-amber-500/5";
      case "outstanding_payment":
        return "border-orange-500/30 bg-slate-900/90 shadow-orange-500/5";
      case "new_purchase":
        return "border-emerald-500/30 bg-slate-900/90 shadow-emerald-500/5";
      case "new_consumption":
        return "border-blue-500/30 bg-slate-900/90 shadow-blue-500/5";
      default:
        return "border-slate-800 bg-slate-950/90";
    }
  };

  return (
    <div id="toast-center-root" className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {notifications.slice(0, 5).map((notif) => (
          <motion.div
            key={notif.id}
            layout
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: -10 }}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md shadow-lg transition-all ${getBgColor(notif.type)}`}
          >
            <div className="mt-0.5">{getIcon(notif.type)}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-slate-200">{notif.title}</h4>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{notif.message}</p>
            </div>
            <button
              onClick={() => dismissNotification(notif.id)}
              className="text-slate-500 hover:text-slate-300 transition-colors shrink-0 p-0.5"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
