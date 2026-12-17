import type { ComponentPropsWithoutRef } from "react";

type TextFieldProps = Omit<ComponentPropsWithoutRef<"input">, "className" | "type"> & {
    label: string;
    type?: "text" | "email" | "password" | "search" | "tel" | "url";
};

export default function TextField({ label, type = "text", ...inputProps }: TextFieldProps) {
    return (
        <label className="field">
            <span>{label}</span>
            <input {...inputProps} type={type} className="input" />
        </label>
    );
}
