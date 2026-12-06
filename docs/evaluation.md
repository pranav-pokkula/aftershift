# Evaluation evidence

The launch-release comparison and separate confirmation experiment are documented in [Recovery decisions under controlled disruption](experiments.md). The historical three-scenario experiment below remains available for comparison.

The deterministic suite compares 107 fixed expected outcomes against the engine, including 18 graph expectations, 13 manifest checks, 22 constraint checks, 40 observed adapter behaviors and 14 evidence checks. Five simulation runs include two passes and three deliberate failures. A failed behavioral rehearsal can represent a correct safety outcome. Assertions and fixture labels are in lib/evaluation.ts. Approval races and ownership checks run separately in the browser suite against PostgreSQL.

```sh
npm run eval -- public/evaluation/results.json
npm test
npm run e2e
```

The graph benchmark measures two-level synthetic fan-out, with three warmups and 21 timed traversals at each size. Timings depend on environment. Precision and recall describe these fixtures. They do not estimate accuracy on arbitrary applications or vendor documents.

## Model comparison

Twelve genuine, local Qwen2.5-1.5B-Instruct Q4_K_M requests cover three fictional announcements. Each announcement received a direct baseline recommendation, a structured-context baseline, an interpreter response and a planner nomination. Temperature was zero, seed 41, output cap 450 tokens. The reference labels are Relay or Cedar for retirement and schema change, and abstention at the initial quota budget. Model size, three scenarios and shared fixture vocabulary limit generalization.

| Method | Retirement | Schema change | Quota reduction | Agreement |
| --- | --- | --- | --- | --- |
| Direct local model | Meridian | Meridian | Meridian | 0/3 |
| Structured-context local model | Aster v1 | Aster v1 | Aster v1 | 0/3 |
| Guarded local model pipeline | Abstained | Abstained | Abstained | 1/3 |

The interpreter introduced unsupported limits in two outputs. It emitted the string “null” for retirement and “1” for a schema change. Both were rejected. In the quota scenario the grounded limit was correct, and all alternatives exceeded the budget or failed another hard constraint. The local model pipeline missed two feasible recoveries. The deterministic path separately completed those scenarios. The model comparison performs candidate evaluation, and grants no approval or commit. [Raw baseline responses and comparisons](../public/evaluation/model-results.json) · [Bound replay responses](../lib/recordings/qwen-v1.json)

## Reproduce local inference

Acquire llama.cpp b12973 and the Qwen2.5-1.5B-Instruct-GGUF Q4_K_M weights from their official releases. Verify the GGUF SHA-256 against the recording metadata. Start the server on loopback, then run these commands in the project directory. The recorder writes replacement evidence files, so use a clean research checkout if retaining the published run.

```sh
llama-server -m /path/to/qwen2.5-1.5b-instruct-q4_k_m.gguf --alias qwen2.5-1.5b-instruct-q4_k_m --host 127.0.0.1 --port 48763 -c 4096
# Separate terminal
node --import tsx scripts/record-model.ts
AFTERSHIFT_LOCAL_MODEL=true node --import tsx scripts/model-smoke.ts
```

Set AFTERSHIFT_LOCAL_MODEL=true for local app live mode. The public server can replay exact recorded scenario inputs. Select **Recorded Qwen response** in Changes and try quota reduction. The original model time and usage describe the recording. Modified inputs require deterministic execution or an independently configured live model. Gemini requires a free-tier project and owner-supplied server credentials. [Qwen weights and license](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) · [llama.cpp](https://github.com/ggml-org/llama.cpp)
