import { useEffect, useState } from "react";

import { FDSelect, type FDSelectOption, type FDSelectProps } from "@nex/fd-ui";

import { SearchCustomersAPI } from "layouts/quotazioni/fetchdata/get/searchCustomers";

import type { WarehouseCustomerSelection } from "../fetchdatas/promos/warehouseData";

type Props = {
  value?: WarehouseCustomerSelection | null;
  onChange: (customer: WarehouseCustomerSelection | null) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  color?: FDSelectProps<string>["color"];
  placeholder: string
};

export default function WarehouseCustomerSelect({
  value,
  onChange,
  disabled = false,
  size = "md",
  color = "neutral",
  placeholder
}: Props) {
  const [searchText, setSearchText] = useState("");
  const [customers, setCustomers] = useState<WarehouseCustomerSelection[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const query = searchText.trim();

    // La ricerca clienti parte da almeno due caratteri. Il cliente selezionato resta comunque memorizzato nella prop `value`.
    if (query.length < 2) {
      setCustomers([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;

    // Evita una richiesta a ogni carattere digitato.
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({
        query,
        limit: "20",
      });

      const result = await SearchCustomersAPI({
        abortController: controller,
        params: params.toString(),

        ChangeLoadStatus: ({ bool = false }) => {
          if (active) {
            setLoading(bool);
          }
        },
      });

      // Ignora la risposta se la ricerca è stata sostituita o smontata.
      if (!active || !result) return;

      const normalizedCustomers = result
        .map((customer) => ({
          code: String(customer.codiceCliente ?? "").trim(),
          name: String(customer.ragioneSociale ?? "").trim(),
        }))
        .filter((customer) => customer.code !== "");

      setCustomers(normalizedCustomers);
    }, 300);

    // Ogni cambio del testo annulla timer e richiesta precedenti. Lo stesso cleanup viene eseguito allo smontaggio.
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchText]);

  // Mantiene visibile il cliente selezionato anche se non è presente nei risultati dell'ultima ricerca.
  const selectedIsAvailable = value != null && customers.some((customer) => customer.code === value.code);

  const availableCustomers = value && !selectedIsAvailable ? [value, ...customers] : customers;

  const options: FDSelectOption<string>[] = availableCustomers.map((customer) => ({
    value: customer.code,
    label: customer.name ? `${customer.code} - ${customer.name}` : customer.code,
  }));



  return (
    <FDSelect
      options={options}
      value={value?.code ?? null}
      onChange={(nextValue) => {
        if (typeof nextValue !== "string") {
          onChange(null);
          return;
        }

        const selectCustomer = availableCustomers.find((customer) => customer.code === nextValue) ?? null;

        onChange(selectCustomer);
      }}
      onSearchChange={setSearchText}
      placeholder={placeholder}
      searchable
      clearable
      fullWidth
      size={size}
      color={color}
      radius="md"
      loading={loading}
      disabled={disabled}
      menuMaxHeight={120}
      menuPlacement="auto"
      virtualized={false}
    />
  );
}
