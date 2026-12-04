-- Expired owners must not overwrite a successor or release its lease.
if redis.call('GET', KEYS[2]) ~= ARGV[1] then return 0 end
local t = redis.call('TIME')
local now = t[1] * 1000 + math.floor(t[2] / 1000)
if ARGV[2] == 'report' then
  local remaining = 300000 - (now - tonumber(ARGV[4]))
  if remaining <= 0 or remaining > 300000 then return 0 end
  redis.call('SET', KEYS[1], ARGV[3], 'PX', remaining)
  redis.call('DEL', KEYS[3])
else
  -- Brief negative caching prevents sequential failure storms for one mint.
  redis.call('SET', KEYS[3], ARGV[3], 'PX', 5000)
end
redis.call('DEL', KEYS[2])
redis.call('ZREM', KEYS[5], ARGV[1])
return 1
