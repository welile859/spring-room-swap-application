
package com.codewithwegza.roomswapapplication.Services;

import com.codewithwegza.roomswapapplication.dto.AuthenticatedUser;
import com.codewithwegza.roomswapapplication.Models.Users;
import com.codewithwegza.roomswapapplication.Repository.UserRepo;
import com.codewithwegza.roomswapapplication.dto.LoginRequest;
import com.codewithwegza.roomswapapplication.dto.RegisterRequest;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepo userRepo;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final JwtService jwtService;

    public AuthService(
            UserRepo userRepo,
            JwtService jwtService) {

        this.userRepo = userRepo;
        this.jwtService = jwtService;
    }

    public String register(RegisterRequest registerRequest) {

        if (userRepo.existsByEmail(registerRequest.getEmail())) {
            return "Email: " + registerRequest.getEmail() + " already exists.";
        }

        Users newUsers = new Users();

        newUsers.setFullName(registerRequest.getFullName());
        newUsers.setEmail(registerRequest.getEmail());
        newUsers.setHashedPassword(
                encoder.encode(registerRequest.getPassword())
        );
        newUsers.setIsVerified(true);

        userRepo.save(newUsers);

        return "success";
    }

    public AuthenticatedUser getAuthenticatedUser(Long userId) {

        Users user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found."
                ));

        return new AuthenticatedUser(
                user.getUserId(),
                user.getFullName(),
                user.getEmail()
        );
    }

    public String login(LoginRequest request) {

        if (!userRepo.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password."
            );
        }

        Users user = userRepo.findByEmail(request.getEmail());

        if (!encoder.matches(
                request.getPassword(),
                user.getHashedPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password."
            );
        }

        return jwtService.generateToken(user.getUserId());
    }
}


