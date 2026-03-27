import { motion } from "framer-motion";

export function EmergencyBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className="mb-6 overflow-hidden rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-rose-100"
    >
      <p className="font-medium text-rose-50">If this is an emergency</p>
      <p className="mt-1 text-rose-100/90">
        For gas smell, fire, major flooding, electrical arcing, or immediate danger — call <strong>911</strong> and your
        property&apos;s emergency line. Howard helps with intake and coordination;{" "}
        <strong>not</strong> emergency dispatch or licensed safety judgment.
      </p>
    </motion.div>
  );
}
