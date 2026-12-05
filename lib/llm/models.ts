// ENS stores a seller's promise as an ordered, comma separated list of models.
export const parseModels = (record: string | undefined) => (record ?? "").split(",").map((m) => m.trim()).filter(Boolean);
