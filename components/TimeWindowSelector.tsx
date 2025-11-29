interface Props {
    value: string;
    onChange: (value: string) => void;
}

export default function TimeWindowSelector({ value, onChange }: Props) {
    return (
        <div>
            <label className="block text-sm font-medium">Time Window</label>
            <select
                className="w-full border p-2 rounded"
                value={value}
                onChange={e => onChange(e.target.value)}
            >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
            </select>
        </div>
    );
}
