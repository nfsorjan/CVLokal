import fixture from "../examples/product-designer.json" with { type: "json" };
import { schema } from "../src/domain";

export function sampleResume() {
    return schema.parse(fixture.resumes[0]);
}
