package com.ticketnest.api.service;

import com.ticketnest.api.dto.request.ChangePasswordRequest;
import com.ticketnest.api.dto.request.CreateMemberRequest;
import com.ticketnest.api.dto.request.UpdateOrganizationRequest;
import com.ticketnest.api.dto.response.OrganizationMemberResponse;
import com.ticketnest.api.dto.response.OrganizationSummaryResponse;
import com.ticketnest.api.entity.Organization;
import com.ticketnest.api.entity.UserAccount;
import com.ticketnest.api.entity.enums.Role;
import com.ticketnest.api.exception.ApiException;
import com.ticketnest.api.mapper.DomainMapper;
import com.ticketnest.api.repository.OrganizationRepository;
import com.ticketnest.api.repository.UserAccountRepository;
import com.ticketnest.api.security.AuthPrincipal;
import com.ticketnest.api.websocket.NotificationSocketHandler;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class OrganizationService {

    private final OrganizationRepository organizationRepository;
    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;
    private final NotificationSocketHandler notificationSocketHandler;

    @Transactional(readOnly = true)
    public OrganizationSummaryResponse get(AuthPrincipal principal) {
        return DomainMapper.toOrganizationSummary(requireOrg(principal));
    }

    @Transactional
    public OrganizationSummaryResponse update(AuthPrincipal principal, UpdateOrganizationRequest req) {
        Organization org = requireOrg(principal);
        org.setName(req.getName().trim());
        org.setEmail(req.getEmail().trim().toLowerCase());
        org.setPhone(req.getPhone() == null ? "" : req.getPhone().trim());
        org.setDescription(req.getDescription() == null ? "" : req.getDescription().trim());
        if (req.getLogo() != null) {
            org.setLogo(req.getLogo().trim());
        }
        return DomainMapper.toOrganizationSummary(organizationRepository.save(org));
    }

    @Transactional
    public void changePassword(AuthPrincipal principal, ChangePasswordRequest req) {
        UserAccount user = userAccountRepository.findById(principal.getUserId())
                .orElseThrow(() -> ApiException.notFound("User account not found."));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userAccountRepository.save(user);
    }

    @Transactional(readOnly = true)
    public List<OrganizationMemberResponse> listMembers(AuthPrincipal principal) {
        Organization org = requireOrg(principal);
        return userAccountRepository.findByOrganizationIdOrderByCreatedAtAsc(org.getId()).stream()
                .map(DomainMapper::toOrganizationMember)
                .toList();
    }

    @Transactional
    public OrganizationMemberResponse addMember(AuthPrincipal principal, CreateMemberRequest req) {
        Organization org = requireOrg(principal);
        String email = req.getEmail().trim().toLowerCase();
        if (userAccountRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        Role role = "ORG_ADMIN".equalsIgnoreCase(req.getRole()) ? Role.ORG_ADMIN : Role.EVENT_STAFF;
        UserAccount member = userAccountRepository.save(UserAccount.builder()
                .organization(org)
                .fullName(req.getFullName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .role(role)
                .build());
        mailService.sendStaffInvite(email, member.getFullName(), org.getName(), role.name());
        notificationSocketHandler.notifyOrganization(
                org.getId(),
                "MEMBER_ADDED",
                "Team Member Added",
                member.getFullName() + " (" + role.name() + ") joined the workspace.",
                null,
                null);
        return DomainMapper.toOrganizationMember(member);
    }

    @Transactional
    public void removeMember(AuthPrincipal principal, String memberId) {
        Organization org = requireOrg(principal);
        if (principal.getUserId().equals(memberId)) {
            throw ApiException.badRequest("You cannot remove your own account.");
        }
        UserAccount member = userAccountRepository.findByIdAndOrganizationId(memberId, org.getId())
                .orElseThrow(() -> ApiException.notFound("Team member not found."));
        userAccountRepository.delete(member);
    }

    public Organization requireOrg(AuthPrincipal principal) {
        if (principal.getOrganizationId() == null) {
            throw ApiException.forbidden("No organization workspace linked to this account.");
        }
        return organizationRepository.findById(principal.getOrganizationId())
                .orElseThrow(() -> ApiException.notFound("Organization not found."));
    }
}
