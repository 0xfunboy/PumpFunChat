# PumpFunChat

A TypeScript moderation bot for Pump.fun chat rooms, forked from
[XEmberli/PumpFun](https://github.com/XEmberli/PumpFun). The [bot](bot.ts)
checks messages for blocked content and repeated posts. It can submit
moderation actions, including bans, so review the rules before connecting it
to a room you manage.

## Project status

This snapshot contains the script without a package manifest or lockfile.
It imports `pump-chat-client`, `dotenv` and `axios`. Check their versions
and compatibility with the current chat service before running it.

The script reads `ROOM_ID` for the room’s contract address and
`SESSION_COOKIE` for the authenticated session. Keep session details local
and out of version control.

[Original stream reference](https://pump.fun/coin/3NhfvwKrqmPEcNe1Z1nLRTA3brzNUZHW5rcvqcmvpump)

## Licensing

Licensing scope and preserved third-party permissions are documented in [LICENSING.md](LICENSING.md). The [0xfunboy Non-Commercial License](LICENSE.md) covers eligible original material only.
