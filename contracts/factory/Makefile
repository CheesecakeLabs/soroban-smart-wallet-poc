# SOROBAN envs that are sourced by stellar-cli automatically:
export SOURCE_ACCOUNT=SBGBHNOXA5MUG6WVVK6WRS6HOFFM34E4N3AJKFSI34WLSKIPQVXRCNTW # This is the stellar-cli source account to deploy the factory contract

# Envs used for the factory contract
export WASM_HASH=864a7512cda0a685c8b24c19575e2b1957da20590181d608441aff87243c4afa # This is the hash of the wasm file for the smart wallet contract

fmt:
	cargo fmt --all

clean:
	cargo clean

build: fmt
	stellar contract build
	@ls -l ../target/wasm32v1-none/release/factory.wasm

test:
	cargo test

upload:
	stellar contract upload \
	-s $(SOURCE_ACCOUNT) \
	--wasm ../target/wasm32v1-none/release/factory.wasm

deploy: clean build
	stellar contract deploy \
	-s $(SOURCE_ACCOUNT) \
	--wasm ../target/wasm32v1-none/release/factory.wasm \
	-- \
	--wasm_hash $(WASM_HASH)
